import { BaseService } from '../../../../common/base'
import {
  Inject,
  Injectable,
  NotFoundException,
  PreconditionFailedException,
} from '@nestjs/common'
import {
  AgrupacionHojaRutaRepository,
  HojaRutaDocumentoRepository,
  HojaRutaRepository,
  ParticipanteHojaRutaRepository,
  ReferenciaHojaRutaRepository,
} from '../repository'
import {
  CrearHojaRutaDto,
  FiltroHojasRutaDto,
  FiltroListaReferenciasHojaRutaDto,
  ListaReferenciasHojaRutaDto,
  ListarSolicitudRespuestaDto,
  ParticipanteCierreDto,
  ReabrirHojaRutaDto,
} from '../dto'
import {
  ListaCantidadType,
  ParticipanteAuditoria,
} from '../../../../common/dto/abstract-controller.dto'
import { Documento } from '../../documentos/entity'
import { EntityManager } from 'typeorm'
import {
  Compartido,
  GrupoParam,
  ParamBandeja,
  ParamSolicitante,
  ParamTipoParticipanteHR,
} from '../../../../common/constants/parametro.enum'
import dayjs from 'dayjs'
import {
  EstadoHojaRuta,
  EstadoHojaRutaDocumento,
  EstadoParticipanteHojaRuta,
  ESTADOS_HOJAS_RUTA_QUE_NO_SE_PUEDE_REFERENCIAR,
  JustificacionCierreHRAgrupacion,
  OrigenHojaRuta,
  RealizarAccionComo,
} from '../constant'
import { Messages } from '../../../../common/constants/response-messages'
import { DocumentoService } from '../../documentos/service'
import { EstadoDocumento } from '../../documentos/constant'
import { PermisosHojaRutaDto } from '../../bandeja-hojas-ruta/dto'
import {
  PermisosEditorHojaRuta,
  PermisosTablaHojaRuta,
  PermisosVisorHojaRuta,
} from '../../bandeja-hojas-ruta/types'
import { UtilService } from '../../../../common/lib/util.service'
import {
  DatosRemitenteSolicitudDto,
  ValorDerivadoDto,
} from '../../bandeja-documentos/dto/detalle-hoja-ruta.dto'
import { Derivacion } from '../../derivaciones/entity'
import {
  ParticipanteDerivacionJSON,
  TareasCompletadasEnum,
  TareasHojaRutaType,
} from '../types'
import { MENSAJE_HOJA_RUTA_SIN_CITE } from '../../../../common/constants'
import { HojaRuta, ParticipanteHojaRuta } from '../entity'
import { ParametroService } from '../../../parametricas/service'
import { ParticipanteReaperturaDto } from '../dto/listar-solicitud-respuesta.dto'
import { ConsultaUsuarioInternoService } from '../../../admin/usuarios-internos/service'
import { UsuarioCargoEstado } from '../../../admin/cargos/constant'
import { ReferenciaCreateDto } from '../../../componentes/referencia/dto/referencia.dto'
import { verificaSiPuedoCompartirHojaRuta } from '../../../compartidos/utilitarios'
import { UsuarioService } from '../../../../core/usuario/service/usuario.service'

@Injectable()
export class HojaRutaService extends BaseService {
  constructor(
    @Inject(HojaRutaRepository)
    private hojaRutaRepositorio: HojaRutaRepository,
    @Inject(HojaRutaDocumentoRepository)
    private hojaRutaDocumentoRepositorio: HojaRutaDocumentoRepository,
    @Inject(ParticipanteHojaRutaRepository)
    private participanteHojaRutaRepositorio: ParticipanteHojaRutaRepository,
    @Inject(ReferenciaHojaRutaRepository)
    private referenciaHojaRutaRepositorio: ReferenciaHojaRutaRepository,
    @Inject(AgrupacionHojaRutaRepository)
    private agrupacionHojaRutaRepositorio: AgrupacionHojaRutaRepository,
    private documentoServicio: DocumentoService,
    private parametrosServicio: ParametroService,
    private usuarioServicio: UsuarioService,
    private consultaUsuarioInterno: ConsultaUsuarioInternoService
  ) {
    super()
  }

  runTransaction<E>(op: (entityManager: EntityManager) => Promise<E>) {
    return this.hojaRutaRepositorio.runTransaction(op)
  }

  private async listarHojasRuta(
    filtro: {
      limite: number
      saltar: number
      filtro?: string
      bandeja?: ParamBandeja
      estadosHojaRuta?: string[]
      fechaAnulacionHojaRuta?: Date
      asunto?: string
      hojaRuta?: string
      idHojaRuta?: string
      orden?: string
      sentido?: 'ASC' | 'DESC'
      //filtro tareas hoja de ruta
      accionRealizadaList?: string[]
      //filtro derivado por
      derivadoPor?: string
      proveidoPor?: string
      fechaIniDerivadoPor?: string
      fechaFinDerivadoPor?: string
      //filtro derivado a
      derivadoA?: string
      proveidoA?: string
      fechaIniDerivadoA?: string
      fechaFinDerivadoA?: string
      //filtro cerrado por
      fechaIniCerradoPor?: string
      fechaFinCerradoPor?: string
      //filtro ventanilla digital
      tipoRemitenteLista?: Array<string>
      ventanillaLista?: Array<string>
      remitente?: string
      fechaIniRecepcionado?: string
      fechaFinRecepcionado?: string
      //fecha solicitud
      fechaIniSolicitud?: string
      fechaFinSolicitud?: string
      //filtro etiquetas
      etiqueta?: string[]
      compartido?: Compartido
    },
    idsCargos: string[] | undefined,
    realizarAccionComo: RealizarAccionComo | undefined,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string
  ) {
    const parametricasPrioridad =
      await this.parametrosServicio.buscarParametrosPorGrupo(
        GrupoParam.PRIORIDAD_DERIVACION
      )

    const [rows, count] =
      await this.participanteHojaRutaRepositorio.listarPorParticipante(
        filtro,
        idsCargos
          ? idsCargos
          : participante.datosParticipante.map((item) => item.idTipo),
        participante,
        usuarioAuditoria
      )

    const idsUsuarios = rows
      .filter(
        (row) =>
          row.hojaRuta.estaCon &&
          row.hojaRuta.estaCon.idUsuario !== usuarioAuditoria
      )
      .map((row) => row.hojaRuta.estaCon.idUsuario)

    const usuariosFotosPerfiles =
      await this.usuarioServicio.buscarFotoPerfilUsuarios(
        idsUsuarios.filter((id) => id !== null)
      )

    const rowsParseado: ListarSolicitudRespuestaDto[] = []
    for (const row of rows) {
      let valorDerivadoPor: ValorDerivadoDto | undefined = undefined
      let valorDerivadoA: ValorDerivadoDto | undefined = undefined

      if (row.derivadoA) {
        valorDerivadoA = this.armarDatoDerivado(
          row.derivadoA,
          row.hojaRuta.estado as EstadoHojaRuta,
          parametricasPrioridad
        )
      }

      if (
        row.derivadoPor &&
        (row.estaConmigo || row.bandeja === ParamBandeja.HOJAS_RUTA_ATENDIDAS)
      ) {
        valorDerivadoPor = this.armarDatoDerivado(
          row.derivadoPor,
          row.hojaRuta.estado as EstadoHojaRuta,
          parametricasPrioridad
        )
      }

      let participanteConHojaRuta:
        | undefined
        | {
            nombrePersona: string
            nombreParticipante: string
            srcFotoPerfil?: string | null
            genero?: string | null
          } = undefined

      // BUSCAMOS EL USUARIO CON EL QUE SE ENCUENTRA LA HOJA DE RUTA
      if (
        row.hojaRuta.estaCon &&
        row.hojaRuta.estaCon.idUsuario !== usuarioAuditoria
      ) {
        const usuarioEstaCon = usuariosFotosPerfiles.find(
          (usuario) => usuario.id === row.hojaRuta.estaCon.idUsuario
        )

        participanteConHojaRuta = {
          nombrePersona: row.hojaRuta.estaCon.nombrePersona,
          nombreParticipante: row.hojaRuta.estaCon.titulo,
          srcFotoPerfil: usuarioEstaCon?.persona?.fotoPerfil
            ? UtilService.armarURLSegura(
                String(process.env.URL_BACKEND),
                `storage/foto-perfil`,
                usuarioEstaCon.persona.fotoPerfil
              )
            : null,
          genero: usuarioEstaCon?.persona?.genero || null,
        }
      }

      const remitente: DatosRemitenteSolicitudDto = {
        nombrePersona: row.hojaRuta.datosSolicitante?.nombrePersona,
        fechaCreacion: dayjs(row.hojaRuta.fechaCreacion).format('YYYY-MM-DD'),
        titulo: row.hojaRuta.datosSolicitante?.titulo,
        tipoSolicitante: row.hojaRuta.datosSolicitante?.solicitante,
      }

      let nombreVentanillaRecepcion: string | null = null
      if (row.hojaRuta.origen === OrigenHojaRuta.EXTERNO_FISICO) {
        nombreVentanillaRecepcion = row.hojaRuta.datosOrigen?.nombre
      }

      let cerradoPor: ParticipanteCierreDto | undefined = undefined
      if (row.hojaRuta.estado === EstadoHojaRuta.CERRADO) {
        cerradoPor = {
          nombrePersona:
            participante.tipo === ParamTipoParticipanteHR.USUARIO ||
            participante.tipo === ParamTipoParticipanteHR.ENTIDAD
              ? row.hojaRuta.cargoCierre?.nombre
              : UtilService.armarNombreCompleto(
                  row.hojaRuta.usuarioCierre?.persona
                ),
          nombreParticipante:
            participante.tipo === ParamTipoParticipanteHR.USUARIO ||
            participante.tipo === ParamTipoParticipanteHR.ENTIDAD
              ? row.hojaRuta.cargoCierre?.organismo.nombre
              : row.hojaRuta.cargoCierre?.nombre,
          fecha: dayjs(row.hojaRuta.fechaCierre).format('YYYY-MM-DD'),
          motivoCierre: row.hojaRuta.motivoCierre,
        }
      }
      let reabiertoPor: ParticipanteReaperturaDto | undefined = undefined
      if (row.hojaRuta.motivoReapertura) {
        reabiertoPor = {
          nombrePersona:
            participante.tipo === ParamTipoParticipanteHR.USUARIO ||
            participante.tipo === ParamTipoParticipanteHR.ENTIDAD
              ? row.hojaRuta.cargoReapertura?.nombre
              : row.hojaRuta.usuarioReapertura?.persona
                ? UtilService.armarNombreCompleto(
                    row.hojaRuta.usuarioReapertura?.persona
                  )
                : '',
          nombreParticipante:
            participante.tipo === ParamTipoParticipanteHR.USUARIO ||
            participante.tipo === ParamTipoParticipanteHR.ENTIDAD
              ? row.hojaRuta.cargoReapertura?.organismo.nombre
              : row.hojaRuta.cargoReapertura?.nombre,
          fecha: dayjs(row.hojaRuta.fechaReapertura).format('YYYY-MM-DD'),
          motivoReapertura: row.hojaRuta.motivoReapertura,
        }
      }

      let mensajeTareasPendientes: string | undefined = undefined
      if (row.tareasHojaRuta && row.tareasHojaRuta?.pendientes.length > 0) {
        const totalPendientes = row.tareasHojaRuta?.pendientes.length
        if (row.estaConmigo) {
          mensajeTareasPendientes = `Tienes ${totalPendientes} documento${totalPendientes > 1 ? 's' : ''} pendiente${totalPendientes > 1 ? 's' : ''}.`
        } else {
          mensajeTareasPendientes = `Tienes ${totalPendientes} documento${totalPendientes > 1 ? 's' : ''} que requiere${totalPendientes > 1 ? 'n' : ''} tu atención.`
        }
      }

      let mensajeDerivadoPor: string | undefined = undefined
      if (row.estaConmigo && !row.derivadoPor) {
        mensajeDerivadoPor =
          'Sin derivaciones.\n' +
          (mensajeTareasPendientes ? mensajeTareasPendientes : '')
      }

      if (!row.estaConmigo) {
        if (row.tareasHojaRuta && row.tareasHojaRuta?.pendientes?.length > 0) {
          mensajeDerivadoPor =
            'No se le ha derivado la hoja de ruta.\n' + mensajeTareasPendientes
        } else {
          mensajeDerivadoPor = 'No se le ha derivado la hoja de ruta.'
        }
      }

      rowsParseado.push({
        idHojaRuta: row.hojaRuta.id,
        cite: row.hojaRuta.cite?.cite || MENSAJE_HOJA_RUTA_SIN_CITE,
        asunto: row.hojaRuta.asunto,
        tipo: row.hojaRuta.paramSolicitante.nombre,
        fechaCreacion: dayjs(row.fechaCreacion).format('YYYY-MM-DD'),
        fechaSolicitud: row.hojaRuta.fechaSolicitud
          ? dayjs(row.hojaRuta.fechaSolicitud).format('YYYY-MM-DD')
          : null,
        fechaAtencion: row.hojaRuta.fechaCierre
          ? dayjs(row.hojaRuta.fechaCierre).format('YYYY-MM-DD')
          : null,
        participante: {
          idTipo: row.idTipoParticipante,
          tipo: row.tipoParticipante,
          nombreCargo: row.participanteTipoCargo?.nombre,
        },
        participanteConHojaRuta: participanteConHojaRuta,
        estado: row.hojaRuta.estado,
        accionRealizada: row.tareasHojaRuta?.ultimaTareaCompletada,
        accionesPermitidas: await this.obtenerAccionesTablaHojaRutaParticipante(
          row,
          {
            tipo: participante.tipo,
            idTipo: row.idTipoParticipante,
            realizarAccionComo: realizarAccionComo,
          },
          participante,
          usuarioAuditoria
        ),
        valorDerivadoPor: valorDerivadoPor,
        valorDerivadoA: valorDerivadoA,
        revisionesDocumento: row.tareasHojaRuta?.pendientes.sort((a, b) => {
          return dayjs(b.fecha).unix() - dayjs(a.fecha).unix()
        }),
        seAgrupoEn: row.hojaRuta.agrupacionHRFinalizadaList[0]
          ? {
              id: row.hojaRuta.agrupacionHRFinalizadaList[0].hojaRuta.id,
              cite: row.hojaRuta.agrupacionHRFinalizadaList[0].hojaRuta.cite
                .cite,
              fecha: dayjs(
                row.hojaRuta.agrupacionHRFinalizadaList[0].fechaCreacion
              ).format('YYYY-MM-DD'),
            }
          : undefined,
        cerradoPor: cerradoPor,
        reabiertoPor: reabiertoPor,
        esCopia: row.hojaRuta.cite?.copia || false,
        tareasPendientes: row.tareasHojaRuta?.pendientes.length || 0,
        citeHojaRutaPadre: row.hojaRuta.hojaRutaPadre?.cite?.cite || undefined,
        mensajeTareasPendientes: mensajeTareasPendientes,
        mensajeDerivadoPor: mensajeDerivadoPor,
        remitente: remitente,
        nombreVentanillaRecepcion: nombreVentanillaRecepcion,
        solicitudConRespuesta:
          (participante.tipo === ParamTipoParticipanteHR.ENTIDAD ||
            participante.tipo === ParamTipoParticipanteHR.USUARIO) &&
          row.hojaRuta.respuestaSolicitud?.length > 0,
        etiquetas: row.etiquetaParticipanteHRList.map(
          (etiPartHR) => etiPartHR.idEtiqueta
        ),
        cantidadUsuariosCompartidos:
          row.hojaRuta.cantidadUsuariosCompartidos || 0,
      })
    }
    const resultadoPaginado: ListaCantidadType<unknown> = [rowsParseado, count]
    return resultadoPaginado
  }

  async listarHojasRutaPendientes(
    idsCargo: string[] | undefined,
    filtro: FiltroHojasRutaDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string
  ) {
    return await this.listarHojasRuta(
      {
        limite: filtro.limite,
        saltar: filtro.saltar,
        filtro: filtro.filtro,
        orden: filtro.orden,
        sentido: filtro.sentido,
        // FILTROS COMPARTIDOS POR TODOS LOS ROLES
        bandeja: ParamBandeja.HOJAS_RUTA_PENDIENTES,
        asunto: filtro.asunto,
        hojaRuta: filtro.hojaRuta,
        idHojaRuta: filtro.idHojaRuta,
        compartido: filtro.compartido,

        //filtro derivado por
        derivadoPor: filtro.derivadoPor,
        proveidoPor: filtro.proveidoPor,
        fechaIniDerivadoPor: filtro.fechaIniDerivadoPor,
        fechaFinDerivadoPor: filtro.fechaFinDerivadoPor,
        //filtro ventanilla fisica
        tipoRemitenteLista: filtro.tipoRemitenteLista,
        ventanillaLista: filtro.ventanillaLista,
        remitente: filtro.remitente,
        fechaIniRecepcionado: filtro.fechaIniRecepcionado,
        fechaFinRecepcionado: filtro.fechaFinRecepcionado,
        //filtro etiqueta
        etiqueta: filtro.etiqueta,
      },
      idsCargo,
      filtro.realizarAccionComo,
      participante,
      usuarioAuditoria
    )
  }

  // HOJAS DE RUTA PARA USUARIO CIUDADANO PENDIENTES
  async listarHojasRutaTipoParticipante(
    filtro: FiltroHojasRutaDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string
  ) {
    return await this.listarHojasRuta(
      {
        limite: filtro.limite,
        saltar: filtro.saltar,
        filtro: filtro.filtro,
        asunto: filtro.asunto,
        hojaRuta: filtro.hojaRuta,
        idHojaRuta: filtro.idHojaRuta,
        orden: filtro.orden,
        sentido: filtro.sentido,
        estadosHojaRuta: filtro.estado,
        fechaIniSolicitud: filtro.fechaIniSolicitud,
        fechaFinSolicitud: filtro.fechaFinSolicitud,
        tipoRemitenteLista: filtro.tipoRemitenteLista,
      },
      [],
      undefined,
      participante,
      usuarioAuditoria
    )
  }

  async listarHojasRutaAtendidas(
    idsCargos: string[] | undefined,
    filtro: FiltroHojasRutaDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string
  ) {
    this.logger.debug(filtro)
    return await this.listarHojasRuta(
      {
        limite: filtro.limite,
        saltar: filtro.saltar,
        filtro: filtro.filtro,
        orden: filtro.orden,
        sentido: filtro.sentido,
        bandeja: ParamBandeja.HOJAS_RUTA_ATENDIDAS,
        asunto: filtro.asunto,
        hojaRuta: filtro.hojaRuta,
        idHojaRuta: filtro.idHojaRuta,
        // estadosHojaRuta: filtro.estado,
        accionRealizadaList: filtro.accionRealizada,
        //filtro derivado por
        derivadoPor: filtro.derivadoPor,
        fechaIniDerivadoPor: filtro.fechaIniDerivadoPor,
        fechaFinDerivadoPor: filtro.fechaFinDerivadoPor,
        proveidoPor: filtro.proveidoPor,
        //filtro derivado a
        derivadoA: filtro.derivadoA,
        fechaIniDerivadoA: filtro.fechaIniDerivadoA,
        fechaFinDerivadoA: filtro.fechaFinDerivadoA,
        proveidoA: filtro.proveidoA,
        //filtro ventanilla fisica
        tipoRemitenteLista: filtro.tipoRemitenteLista,
        ventanillaLista: filtro.ventanillaLista,
        remitente: filtro.remitente,
        fechaIniRecepcionado: filtro.fechaIniRecepcionado,
        fechaFinRecepcionado: filtro.fechaFinRecepcionado,
        //filtro etiqueta
        etiqueta: filtro.etiqueta,
        compartido: filtro.compartido,
      },
      idsCargos,
      filtro.realizarAccionComo,
      participante,
      usuarioAuditoria
    )
  }

  async listarHojasRutaArchivadas(
    idsCargos: string[] | undefined,
    filtro: FiltroHojasRutaDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string
  ) {
    return await this.listarHojasRuta(
      {
        limite: filtro.limite,
        saltar: filtro.saltar,
        filtro: filtro.filtro,
        bandeja: ParamBandeja.HOJAS_RUTA_ARCHIVADAS,
        asunto: filtro.asunto,
        hojaRuta: filtro.hojaRuta,
        idHojaRuta: filtro.idHojaRuta,
        //filtro derivado por
        derivadoPor: filtro.derivadoPor,
        proveidoPor: filtro.proveidoPor,
        fechaIniDerivadoPor: filtro.fechaIniDerivadoPor,
        fechaFinDerivadoPor: filtro.fechaFinDerivadoPor,
        //filtro derivado a
        derivadoA: filtro.derivadoA,
        proveidoA: filtro.proveidoA,
        fechaIniDerivadoA: filtro.fechaIniDerivadoA,
        fechaFinDerivadoA: filtro.fechaFinDerivadoA,
        //filtro cerrado por
        fechaIniCerradoPor: filtro.fechaIniCerradoPor,
        fechaFinCerradoPor: filtro.fechaFinCerradoPor,
        //filtro etiqueta
        etiqueta: filtro.etiqueta,
        compartido: filtro.compartido,
      },
      idsCargos,
      filtro.realizarAccionComo,
      participante,
      usuarioAuditoria
    )
  }

  async listarHojasRutasPorEstado(
    estadoHojaRuta: string[],
    fechaAnulacionHojaRuta: Date | undefined,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string
  ) {
    const [rows] = await this.listarHojasRuta(
      {
        limite: 10,
        saltar: 0,
        estadosHojaRuta: estadoHojaRuta,
        fechaAnulacionHojaRuta: fechaAnulacionHojaRuta,
      },
      undefined,
      undefined,
      participante,
      usuarioAuditoria
    )
    return rows
  }

  async obtenerTotalHojasRutaAnuladasPorFecha(
    fechaAnulacionHojaRuta: Date,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    return await this.participanteHojaRutaRepositorio.obtenerTotalSolicitudesAnuladas(
      fechaAnulacionHojaRuta,
      usuarioAuditoria,
      transaction
    )
  }

  async crearHojaRuta(
    datos: CrearHojaRutaDto,
    participante: {
      tipo: ParamTipoParticipanteHR
      idTipo: string
      idUsuario: string
      esInterino?: boolean | null
    },
    tareasHojaRuta: TareasHojaRutaType | undefined,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const op = async (transaction: EntityManager) => {
      const nuevaHojaRuta = await this.hojaRutaRepositorio.crear(
        {
          asunto: datos.asunto,
          solicitante: datos.solicitante,
          idUsuarioOrigen: participante.idUsuario,
          idCargoOrigen:
            participante.tipo === ParamTipoParticipanteHR.CARGO
              ? participante.idTipo
              : null,
          idOrganismo: datos.idOrganismo,
          origen: datos.origenHojaRuta,
          estaCon: datos.estaConParticipante,
          datosSolicitante: datos.datosSolicitante,
          idHojaRutaPadre: datos.idHojaRutaPadre,
          datosOrigen: datos.datosOrigen,
          idVentanillaOrigen: datos.idVentanillaOrigen,
          remitente:
            datos.datosSolicitante.solicitante ===
              ParamSolicitante.PERSONA_NATURAL ||
            datos.datosSolicitante.solicitante ===
              ParamSolicitante.USUARIO_INTERNO
              ? datos.datosSolicitante.nombrePersona
              : datos.datosSolicitante.titulo,
        },
        usuarioAuditoria,
        transaction
      )

      await this.participanteHojaRutaRepositorio.crear(
        {
          tipoParticipante: participante.tipo,
          idTipoParticipante: participante.idTipo,
          participanteInterino: participante.esInterino,
          estaConmigo: true,
          bandeja: ParamBandeja.HOJAS_RUTA_PENDIENTES,
          idHojaRuta: nuevaHojaRuta.id,
          idUsuario:
            participante.tipo === ParamTipoParticipanteHR.CARGO ||
            participante.tipo === ParamTipoParticipanteHR.USUARIO
              ? usuarioAuditoria
              : null,
          tareasHojaRuta: tareasHojaRuta ?? null,
          participeEnHojaRuta: true,
          documentosEnLosQueParticipe: datos.idDocumento
            ? [datos.idDocumento]
            : [],
        },
        usuarioAuditoria,
        transaction
      )

      return nuevaHojaRuta
    }
    return transaction ? await op(transaction) : await this.runTransaction(op)
  }

  async buscarDocumentos(idHojaRuta: string, transaction?: EntityManager) {
    const hojaRutaDocumentos =
      await this.hojaRutaDocumentoRepositorio.buscarDocumentosHojaRuta(
        idHojaRuta,
        transaction
      )

    const documentos: Documento[] = hojaRutaDocumentos.map((item) => {
      return item.documento
    })

    return documentos
  }

  async asociarDocumento(
    datos: {
      idHojaRuta: string
      idDocumento: string
      idDerivacion: string | null
      estado?: EstadoHojaRutaDocumento
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    await this.hojaRutaDocumentoRepositorio.crear(
      datos,
      usuarioAuditoria,
      transaction
    )
  }

  async actualizarAsociacionHojaRutaDocumento(
    datos: {
      idDocumento: string
      idHojaRuta: string
      idDerivacion: string | null
      estado: EstadoHojaRutaDocumento
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    // SOLO DEBERÍA ACTUALIZAR CUANDO EL DOCUMENTO ESTA EN ESTADO ASOCIACION_RECHAZADA
    return await this.hojaRutaDocumentoRepositorio.actualizarDocumentoHojaRuta(
      datos,
      datos.idDocumento,
      usuarioAuditoria,
      transaction
    )
  }

  async actualizarAsociacionDocumento(
    datos: {
      estado: string
      idDerivacion?: string
    },
    idHojaRuta: string,
    idDocumento: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    return await this.hojaRutaDocumentoRepositorio.actualizarAsociacionDocumento(
      datos,
      idHojaRuta,
      idDocumento,
      usuarioAuditoria,
      transaction
    )
  }

  async actualizarHojaRuta(
    idHojaRuta: string,
    datosActualizar: Partial<HojaRuta>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    return await this.hojaRutaRepositorio.actualizar(
      idHojaRuta,
      datosActualizar,
      usuarioAuditoria,
      transaction
    )
  }

  async buscarParticipanteHojaRutaActivo(
    idHojaRuta: string,
    participante: {
      tipo: ParamTipoParticipanteHR
      ids: string[]
    },
    usuarioAuditoria: string
  ) {
    if (participante.ids.length === 0) return null
    return await this.hojaRutaRepositorio.buscarParticipanteHojaRutaActivo(
      idHojaRuta,
      participante,
      usuarioAuditoria
    )
  }

  async obtenerDetallePorParticipante(
    idHojaRuta: string,
    participante: {
      tipo: ParamTipoParticipanteHR
      ids: string[]
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    if (participante.ids.length === 0) return null
    return await this.hojaRutaRepositorio.obtenerPorParticipante(
      idHojaRuta,
      participante,
      usuarioAuditoria,
      transaction
    )
  }

  async obtenerDetalleCompartido(idHojaRuta: string) {
    return await this.hojaRutaRepositorio.obtenerDetalleCompartido(idHojaRuta)
  }

  async anularHojaRuta(
    idHojaRuta: string,
    realizarAccionComo: RealizarAccionComo | undefined,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const { participanteSeleccionado } = this.obtenerParticipanteAuditoria(
      'para anular la hoja de ruta',
      participante,
      realizarAccionComo
    )

    const op = async (transaction: EntityManager) => {
      const hojaRuta = await this.obtenerDetallePorParticipante(
        idHojaRuta,
        {
          tipo: participante.tipo,
          ids: participante.datosParticipante.map((item) => item.idTipo),
        },
        usuarioAuditoria,
        transaction
      )

      if (!hojaRuta) {
        throw new NotFoundException(Messages.HOJA_RUTA_NOT_FOUND)
      }

      if (hojaRuta.estado !== EstadoHojaRuta.CREADO) {
        throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_ANULABLE)
      }

      await this.verificarParticipanteEnHojaRuta(
        idHojaRuta,
        participante,
        realizarAccionComo,
        usuarioAuditoria,
        transaction
      )

      await this.actualizarHojaRuta(
        idHojaRuta,
        {
          estado: EstadoHojaRuta.ANULADO,
          idUsuarioAnulacion: usuarioAuditoria,
          idCargoAnulacion: participanteSeleccionado.idTipo,
          fechaAnulacion: dayjs().toDate(),
        },
        usuarioAuditoria,
        transaction
      )

      const documentoIds = hojaRuta.hojaRutaDocList.map((doc) => {
        return doc.documento.id
      })

      for (const idDocumento of documentoIds) {
        await this.documentoServicio.anularDocumento(
          idDocumento,
          participanteSeleccionado.idTipo,
          usuarioAuditoria,
          transaction
        )
      }

      await this.participanteHojaRutaRepositorio.actualizarParticipantesHojaRuta(
        idHojaRuta,
        { estado: EstadoParticipanteHojaRuta.INACTIVO },
        usuarioAuditoria,
        transaction
      )

      return hojaRuta.id
    }

    return transaction ? await op(transaction) : await this.runTransaction(op)
  }

  async eliminarHojaRuta(
    idHojaRuta: string,
    participante: ParticipanteAuditoria,
    realizarAccionComo: RealizarAccionComo | undefined,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const op = async (transaction: EntityManager) => {
      const hojaRuta = await this.obtenerDetallePorParticipante(
        idHojaRuta,
        {
          tipo: participante.tipo,
          ids: participante.datosParticipante.map((item) => item.idTipo),
        },
        usuarioAuditoria
      )

      if (!hojaRuta) {
        throw new NotFoundException(Messages.HOJA_RUTA_NOT_FOUND)
      }

      if (hojaRuta.estado !== EstadoHojaRuta.NUEVO || hojaRuta.idCite) {
        throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_ELIMINABLE)
      }

      await this.verificarParticipanteEnHojaRuta(
        idHojaRuta,
        participante,
        realizarAccionComo,
        usuarioAuditoria
      )

      const documentoIds = hojaRuta.hojaRutaDocList.map((doc) => {
        return doc.documento.id
      })

      for (const idDocumento of documentoIds) {
        await this.documentoServicio.eliminarDocumento(
          idDocumento,
          usuarioAuditoria,
          transaction
        )
      }

      await this.participanteHojaRutaRepositorio.actualizarParticipantesHojaRuta(
        idHojaRuta,
        { estado: EstadoParticipanteHojaRuta.INACTIVO },
        usuarioAuditoria,
        transaction
      )

      return await this.hojaRutaRepositorio.eliminar(
        idHojaRuta,
        usuarioAuditoria,
        transaction
      )
    }

    return transaction ? await op(transaction) : await this.runTransaction(op)
  }

  async verificarParticipanteEnHojaRuta(
    idHojaRuta: string,
    participante: ParticipanteAuditoria,
    realizarAccionComo: RealizarAccionComo | undefined,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const hojaRuta = await this.obtenerDetallePorParticipante(
      idHojaRuta,
      {
        tipo: participante.tipo,
        ids: participante.datosParticipante.map((item) => item.idTipo),
      },
      usuarioAuditoria,
      transaction
    )

    if (!hojaRuta) {
      throw new NotFoundException(Messages.HOJA_RUTA_NOT_FOUND)
    }

    const { idTipoParticipante } = this.obtenerParticipanteAuditoria(
      undefined,
      participante,
      realizarAccionComo
    )

    const buscarParticipante = hojaRuta.participantes.find(
      (itemParticipante) => {
        if (
          participante.tipo === itemParticipante.tipoParticipante &&
          idTipoParticipante === itemParticipante.idTipoParticipante
        ) {
          return itemParticipante
        }
      }
    )

    if (!buscarParticipante) {
      throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_BANDEJA)
    }

    return { hojaRuta, participanteAuditoria: buscarParticipante }
  }

  async buscarHojasRutaParaReferenciar(
    filtroBusqueda: FiltroListaReferenciasHojaRutaDto
  ) {
    let referenciasExistentesHR: string[] | undefined = undefined

    if (filtroBusqueda.idHojaRuta) {
      const referenciasHR =
        await this.referenciaHojaRutaRepositorio.listarReferenciasHojaRuta(
          filtroBusqueda.idHojaRuta
        )
      referenciasExistentesHR = referenciasHR.map(
        (item) => item.idHojaRutaReferencia
      )
    }

    const listaHojasRuta =
      await this.hojaRutaRepositorio.buscarHojasRutaParaReferencias(
        filtroBusqueda,
        referenciasExistentesHR
      )

    const result: ListaReferenciasHojaRutaDto[] = listaHojasRuta[0].map(
      (item) => {
        return {
          idHojaRuta: item.id,
          cite: item.cite.cite,
        }
      }
    )

    const respuestaPaginada: [ListaReferenciasHojaRutaDto[], number] = [
      result,
      listaHojasRuta[1],
    ]

    return respuestaPaginada
  }

  async buscarHojaRutaPorId(idHojaRuta: string, transaction?: EntityManager) {
    return await this.hojaRutaRepositorio.buscarPorId(idHojaRuta, transaction)
  }

  async buscarHojasRutaPorIdConEtiquetas(
    idHojaRuta: string,
    transaction?: EntityManager
  ) {
    return await this.hojaRutaRepositorio.buscarPorIdConEtiquetas(
      idHojaRuta,
      transaction
    )
  }

  async buscarHojaRutaPorCite(cite: string, transaction?: EntityManager) {
    return await this.hojaRutaRepositorio.buscarHojaRutaPorCite(
      cite,
      transaction
    )
  }

  async buscarReferenciasHojaRuta(
    idHojaRuta: string,
    transaction?: EntityManager
  ) {
    return await this.referenciaHojaRutaRepositorio.listarReferenciasHojaRuta(
      idHojaRuta,
      transaction
    )
  }

  async buscarAgrupacionesHojaRuta(
    idHojaRuta: string,
    transaction?: EntityManager
  ) {
    return await this.agrupacionHojaRutaRepositorio.listarAgrupacionesPorHojaRuta(
      idHojaRuta,
      transaction
    )
  }

  async buscarHojaRutaAgrupada(
    idHojaRutaAgrupada: string,
    transaction?: EntityManager
  ) {
    return await this.agrupacionHojaRutaRepositorio.buscarHojaRutaAgrupada(
      idHojaRutaAgrupada,
      transaction
    )
  }

  async crearReferenciasHojaRuta(
    referencias: ReferenciaCreateDto[],
    idHojaRutaPrincipal: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    if (referencias.length === 0) return

    if (referencias.some((item) => item.id === idHojaRutaPrincipal)) {
      throw new PreconditionFailedException(
        'No se puede referenciar a la misma hoja de ruta'
      )
    }

    const op = async (transaction: EntityManager) => {
      const hojaRutaReferenciada = await this.buscarHojaRutaPorId(
        idHojaRutaPrincipal,
        transaction
      )
      if (!hojaRutaReferenciada) {
        throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_FOUND)
      }

      for (const referencia of referencias) {
        if (
          ESTADOS_HOJAS_RUTA_QUE_NO_SE_PUEDE_REFERENCIAR.includes(
            hojaRutaReferenciada.estado as EstadoHojaRuta
          )
        ) {
          throw new PreconditionFailedException(
            `La hoja de ruta ${hojaRutaReferenciada.cite.cite} no se puede referenciar debido a que no cuenta con un estado válido.`
          )
        }

        await this.referenciaHojaRutaRepositorio.crear(
          {
            idHojaRuta: idHojaRutaPrincipal,
            idHojaRutaReferencia: referencia.id,
          },
          usuarioAuditoria,
          transaction
        )
      }
    }

    return transaction ? await op(transaction) : await this.runTransaction(op)
  }

  private async obtenerAccionesTablaHojaRutaParticipante(
    participanteHojaRuta: ParticipanteHojaRuta,
    participante: {
      idTipo: string
      tipo: ParamTipoParticipanteHR
      realizarAccionComo: RealizarAccionComo | undefined
    },
    participanteAuditoria: ParticipanteAuditoria,
    usuarioAuditoria: string
  ): Promise<PermisosHojaRutaDto> {
    const accionesHR: PermisosHojaRutaDto = {
      tabla: [],
      visor: [],
    }

    const participeEnHojaRuta =
      (participanteHojaRuta.participeEnHojaRuta ||
        participanteHojaRuta.estaConmigo ||
        (participanteHojaRuta.documentosEnLosQueParticipe &&
          participanteHojaRuta.documentosEnLosQueParticipe?.length > 0)) &&
      participanteHojaRuta.estado === EstadoParticipanteHojaRuta.ACTIVO

    if (!participeEnHojaRuta) return accionesHR

    const estadoHojaRuta: EstadoHojaRuta = participanteHojaRuta.hojaRuta
      .estado as EstadoHojaRuta

    // VERIFICA CARGO AUSENTE O FINALIZADO
    const participanteSeleccionado =
      participanteAuditoria.datosParticipante.find(
        (part) => part.idTipo === participante.idTipo
      )
    const cargoAusente =
      participanteSeleccionado?.estadoAsignacionCargo ===
        UsuarioCargoEstado.AUSENTE || !participanteSeleccionado

    const cargoFinalizado = !participanteAuditoria.datosParticipante.find(
      (item) =>
        item.tipo === ParamTipoParticipanteHR.CARGO &&
        item.idTipo === participante.idTipo
    )
    // FIN VERIFICA CARGO AUSENTE O FINALIZADO

    let puedoTransferirInterino = false
    let puedoTransferirTitular = false

    if (
      participante.tipo === ParamTipoParticipanteHR.CARGO &&
      participante.realizarAccionComo
    ) {
      switch (participante.realizarAccionComo) {
        case RealizarAccionComo.INTERINO: {
          const usuarioTitular =
            await this.consultaUsuarioInterno.obtenerUsuarioCargoTitular(
              participante.idTipo,
              [UsuarioCargoEstado.ACTIVO]
            )
          if (usuarioTitular) puedoTransferirTitular = true
          break
        }
        case RealizarAccionComo.TITULAR: {
          const usuarioInterino =
            await this.consultaUsuarioInterno.obtenerUsuarioCargoInterino(
              participante.idTipo,
              [UsuarioCargoEstado.ACTIVO, UsuarioCargoEstado.PENDIENTE]
            )
          // SOLO SE PUEDE TRANSFERIR AL INTERINO SI EL USUARIO TODAVÍA TIENE ASIGNADO EL CARGO
          if (
            usuarioInterino &&
            participanteAuditoria.datosParticipante.find(
              (item) => item.idTipo === participante.idTipo
            )
          )
            puedoTransferirInterino = true
          break
        }
        default:
          puedoTransferirInterino = false
          puedoTransferirTitular = false
          break
      }
    }

    if (participanteHojaRuta.bandeja === ParamBandeja.HOJAS_RUTA_ARCHIVADAS) {
      this.agregarAccionUnica(
        accionesHR.tabla,
        PermisosTablaHojaRuta.DESARCHIVAR
      )
    }

    if (participanteHojaRuta.estaConmigo) {
      this.agregarAccionesPorRol(
        accionesHR.tabla,
        participante,
        estadoHojaRuta,
        cargoAusente,
        cargoFinalizado,
        puedoTransferirInterino,
        puedoTransferirTitular,
        usuarioAuditoria,
        participanteHojaRuta
      )
    }

    if (participanteHojaRuta.participeEnHojaRuta) {
      this.agregarAccionesParticipeEnHojaRuta(
        accionesHR.tabla,
        participante,
        estadoHojaRuta
      )
    }

    if (
      participanteHojaRuta.documentosEnLosQueParticipe &&
      participanteHojaRuta.documentosEnLosQueParticipe.length > 0 &&
      participante.tipo === ParamTipoParticipanteHR.CARGO
    ) {
      this.agregarAccionUnica(accionesHR.tabla, PermisosTablaHojaRuta.REVISAR)
    }

    const { puedoCompartirlo } = verificaSiPuedoCompartirHojaRuta(
      participanteHojaRuta.hojaRuta,
      usuarioAuditoria
    )
    if (puedoCompartirlo) {
      this.agregarAccionUnica(accionesHR.tabla, PermisosTablaHojaRuta.COMPARTIR)
    }

    return accionesHR
  }

  private agregarAccionesPorRol(
    acciones: PermisosTablaHojaRuta[],
    participante: {
      idTipo: string
      tipo: ParamTipoParticipanteHR
      realizarAccionComo: RealizarAccionComo | undefined
    },
    estadoHojaRuta: EstadoHojaRuta,
    cargoAusente: boolean,
    cargoFinalizado: boolean,
    puedoTransferirInterino: boolean,
    puedoTransferirTitular: boolean,
    usuarioAuditoria: string,
    participanteHojaRuta: ParticipanteHojaRuta
  ) {
    if (puedoTransferirInterino) {
      this.agregarAccionUnica(
        acciones,
        PermisosTablaHojaRuta.TRANSFERIR_AL_INTERINO
      )
    }

    if (cargoFinalizado && puedoTransferirTitular) {
      this.agregarAccionUnica(
        acciones,
        PermisosTablaHojaRuta.TRANSFERIR_AL_TITULAR
      )
    }

    const hojaRutaAgrupada =
      participanteHojaRuta.hojaRuta.agrupacionHRFinalizadaList?.find(
        (agrupacion) =>
          agrupacion.idHojaRutaFinalizada === participanteHojaRuta.hojaRuta.id
      )

    if (
      !cargoAusente &&
      estadoHojaRuta === EstadoHojaRuta.CERRADO &&
      !hojaRutaAgrupada
    ) {
      this.agregarAccionUnica(acciones, PermisosTablaHojaRuta.REABRIR)
    }

    if (estadoHojaRuta === EstadoHojaRuta.NUEVO) {
      const documentosEnviados =
        participanteHojaRuta.hojaRuta.hojaRutaDocList?.filter(
          (hrDoc) =>
            (hrDoc.estado === EstadoHojaRutaDocumento.ACTIVO ||
              hrDoc.estado === EstadoHojaRutaDocumento.PENDIENTE) &&
            hrDoc.documento.idUsuarioPropietario === usuarioAuditoria &&
            hrDoc.documento.estado === EstadoDocumento.EN_REVISION
        )

      if (
        !cargoAusente &&
        (!documentosEnviados || documentosEnviados.length === 0)
      ) {
        this.agregarAccionUnica(acciones, PermisosTablaHojaRuta.ELIMINAR)
      }
    }

    if (
      [
        ParamTipoParticipanteHR.USUARIO,
        ParamTipoParticipanteHR.ENTIDAD,
      ].includes(participante.tipo) &&
      [EstadoHojaRuta.NUEVO, EstadoHojaRuta.CREADO].includes(estadoHojaRuta) &&
      !acciones.includes(PermisosTablaHojaRuta.ELIMINAR)
    ) {
      this.agregarAccionUnica(acciones, PermisosTablaHojaRuta.ELIMINAR)
    }

    if (
      [EstadoHojaRuta.EN_PROCESO, EstadoHojaRuta.CERRADO].includes(
        estadoHojaRuta
      )
    ) {
      this.agregarAccionUnica(acciones, PermisosTablaHojaRuta.SEGUIMIENTO)
    }

    const { puedeDerivar: participantePuedeDerivar, documentosPendientesHR } =
      this.participantePuedeDerivar(participanteHojaRuta, usuarioAuditoria)

    if (!cargoAusente && participantePuedeDerivar) {
      this.agregarAccionUnica(acciones, PermisosTablaHojaRuta.DERIVAR)
    }

    if (estadoHojaRuta === EstadoHojaRuta.CERRADO) {
      this.agregarAccionUnica(acciones, PermisosTablaHojaRuta.ARCHIVAR)
    }

    if (
      participante.tipo === ParamTipoParticipanteHR.CARGO &&
      participanteHojaRuta.idUsuario === usuarioAuditoria
    ) {
      this.agregarAccionUnica(acciones, PermisosTablaHojaRuta.REVISAR)

      if (
        !cargoAusente &&
        estadoHojaRuta === EstadoHojaRuta.EN_PROCESO &&
        (!documentosPendientesHR || documentosPendientesHR.length === 0)
      ) {
        this.agregarAccionUnica(
          acciones,
          PermisosTablaHojaRuta.CERRAR_HOJA_RUTA
        )
      }
    }

    if (participante.tipo === ParamTipoParticipanteHR.VENTANILLA) {
      if (
        [EstadoHojaRuta.NUEVO, EstadoHojaRuta.CREADO].includes(estadoHojaRuta)
      ) {
        this.agregarAccionUnica(acciones, PermisosTablaHojaRuta.EDITAR)
      }
      this.agregarAccionUnica(acciones, PermisosTablaHojaRuta.VER)
    }

    if (
      participante.tipo === ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA ||
      participante.tipo === ParamTipoParticipanteHR.VENTANILLA
    ) {
      if (
        !cargoAusente &&
        estadoHojaRuta === EstadoHojaRuta.EN_PROCESO &&
        (!documentosPendientesHR || documentosPendientesHR.length === 0)
      ) {
        this.agregarAccionUnica(
          acciones,
          PermisosTablaHojaRuta.CERRAR_SOLICITUD
        )
      }
    }

    if (
      [
        ParamTipoParticipanteHR.USUARIO,
        ParamTipoParticipanteHR.ENTIDAD,
      ].includes(participante.tipo) &&
      estadoHojaRuta === EstadoHojaRuta.NUEVO
    ) {
      this.agregarAccionUnica(acciones, PermisosTablaHojaRuta.EDITAR)
    }

    if (participante.tipo === ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA) {
      this.agregarAccionUnica(acciones, PermisosTablaHojaRuta.VER)
    }
  }

  private agregarAccionesParticipeEnHojaRuta(
    acciones: PermisosTablaHojaRuta[],
    participante: {
      idTipo: string
      tipo: ParamTipoParticipanteHR
      realizarAccionComo: RealizarAccionComo | undefined
    },
    estadoHojaRuta: EstadoHojaRuta
  ) {
    if (
      !acciones.includes(PermisosTablaHojaRuta.SEGUIMIENTO) &&
      [EstadoHojaRuta.EN_PROCESO, EstadoHojaRuta.CERRADO].includes(
        estadoHojaRuta
      )
    ) {
      this.agregarAccionUnica(acciones, PermisosTablaHojaRuta.SEGUIMIENTO)
    }

    if (participante.tipo === ParamTipoParticipanteHR.CARGO) {
      if (!acciones.includes(PermisosTablaHojaRuta.REVISAR)) {
        this.agregarAccionUnica(acciones, PermisosTablaHojaRuta.REVISAR)
      }

      if (
        !acciones.includes(PermisosTablaHojaRuta.ARCHIVAR) &&
        estadoHojaRuta === EstadoHojaRuta.CERRADO
      ) {
        this.agregarAccionUnica(acciones, PermisosTablaHojaRuta.ARCHIVAR)
      }
    } else {
      if (!acciones.includes(PermisosTablaHojaRuta.VER)) {
        this.agregarAccionUnica(acciones, PermisosTablaHojaRuta.VER)
      }
    }
  }

  private agregarAccionUnica(
    acciones: PermisosTablaHojaRuta[],
    accion: PermisosTablaHojaRuta
  ) {
    if (!acciones.includes(accion)) {
      acciones.push(accion)
    }
  }

  private participantePuedeDerivar(
    participanteHojaRuta: ParticipanteHojaRuta,
    usuarioAuditoria: string
  ) {
    let puedeDerivar = false
    const documentosQuePertenecenHojaRuta =
      participanteHojaRuta.hojaRuta.hojaRutaDocList?.filter((hrDoc) => {
        return (
          hrDoc.estado === EstadoHojaRutaDocumento.ACTIVO ||
          (hrDoc.documento?.idUsuarioPropietario === usuarioAuditoria &&
            (hrDoc.documento?.estado === EstadoDocumento.EN_REVISION ||
              hrDoc.documento?.estado === EstadoDocumento.BORRADOR ||
              hrDoc.documento?.estado === EstadoDocumento.OBSERVADO)) ||
          (hrDoc.estado === EstadoHojaRutaDocumento.PENDIENTE &&
            hrDoc.documento.estado === EstadoDocumento.PENDIENTE_ASOCIACION)
        )
      })

    const documentosPendientesHR = documentosQuePertenecenHojaRuta?.filter(
      (doc) => {
        return (
          doc.documento.estado === EstadoDocumento.BORRADOR ||
          doc.documento.estado === EstadoDocumento.EN_REVISION ||
          doc.documento.estado === EstadoDocumento.OBSERVADO ||
          doc.documento.estado === EstadoDocumento.PENDIENTE_ASOCIACION
        )
      }
    )

    if (
      (!documentosPendientesHR || documentosPendientesHR.length === 0) &&
      (participanteHojaRuta.hojaRuta.estado === EstadoHojaRuta.EN_PROCESO ||
        participanteHojaRuta.hojaRuta.estado === EstadoHojaRuta.CREADO)
    ) {
      puedeDerivar = true
    }
    return { puedeDerivar, documentosPendientesHR }
  }

  async obtenerPermisosHojaRutaParticipante(
    idHojaRuta: string,
    idTipoParticipante: string,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const participanteHojaRuta =
      await this.participanteHojaRutaRepositorio.buscarParticipantePorHojaRuta(
        idHojaRuta,
        {
          tipo: participante.tipo,
          ids: [idTipoParticipante],
          idUsuario:
            participante.tipo === ParamTipoParticipanteHR.CARGO ||
            participante.tipo === ParamTipoParticipanteHR.USUARIO
              ? usuarioAuditoria
              : null,
        },
        transaction
      )

    let accionesHR: PermisosHojaRutaDto = {
      tabla: [],
      visor: [],
    }
    if (!participanteHojaRuta) {
      return accionesHR
    }

    if (participanteHojaRuta.estado !== EstadoParticipanteHojaRuta.ACTIVO) {
      return accionesHR
    }

    if (participanteHojaRuta.estaConmigo) {
      if (
        participanteHojaRuta.hojaRuta.idUsuarioOrigen === usuarioAuditoria &&
        participanteHojaRuta.hojaRuta.idCargoOrigen === idTipoParticipante &&
        participante.tipo === ParamTipoParticipanteHR.CARGO &&
        participanteHojaRuta.bandeja === ParamBandeja.HOJAS_RUTA_PENDIENTES
      ) {
        accionesHR.visor.push(PermisosVisorHojaRuta.MODIFICAR_ASUNTO_HR)
      }

      const participanteSeleccionado = participante.datosParticipante.find(
        (part) => part.idTipo === idTipoParticipante
      )
      const cargoAusente =
        participanteSeleccionado?.estadoAsignacionCargo ===
          UsuarioCargoEstado.AUSENTE || !participanteSeleccionado

      const { puedeDerivar: participantePuedeDerivar } =
        this.participantePuedeDerivar(participanteHojaRuta, usuarioAuditoria)

      if (
        participantePuedeDerivar &&
        !accionesHR.visor.includes(PermisosVisorHojaRuta.DERIVAR) &&
        !participanteHojaRuta.derivacionAutomaticaConfigurada &&
        !cargoAusente
      ) {
        accionesHR.visor.push(PermisosVisorHojaRuta.DERIVAR)
      }

      if (
        participante.tipo === ParamTipoParticipanteHR.CARGO &&
        participanteHojaRuta.idUsuario === usuarioAuditoria
      ) {
        if (
          (participanteHojaRuta.hojaRuta.estado === EstadoHojaRuta.EN_PROCESO ||
            participanteHojaRuta.hojaRuta.estado === EstadoHojaRuta.CREADO) &&
          !participanteHojaRuta.derivacionAutomaticaConfigurada &&
          !cargoAusente
        ) {
          accionesHR.visor.push(PermisosVisorHojaRuta.CREAR_DOCUMENTO)
        }
      }

      if (participante.tipo === ParamTipoParticipanteHR.VENTANILLA) {
        if (
          (participanteHojaRuta.hojaRuta.estado === EstadoHojaRuta.NUEVO ||
            participanteHojaRuta.hojaRuta.estado === EstadoHojaRuta.CREADO) &&
          !accionesHR.visor.includes(PermisosVisorHojaRuta.DERIVAR)
        ) {
          accionesHR.visor.push(PermisosVisorHojaRuta.DERIVAR)
        }
      }

      if (
        participante.tipo === ParamTipoParticipanteHR.VENTANILLA ||
        participante.tipo === ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA
      ) {
        accionesHR.visor.push(PermisosVisorHojaRuta.CERRAR_SOLICITUD)
      }

      if (
        participante.tipo === ParamTipoParticipanteHR.USUARIO ||
        participante.tipo === ParamTipoParticipanteHR.ENTIDAD
      ) {
        if (
          participanteHojaRuta.hojaRuta.estado === EstadoHojaRuta.NUEVO ||
          participanteHojaRuta.hojaRuta.estado === EstadoHojaRuta.CREADO
        ) {
          accionesHR.visor.push(PermisosVisorHojaRuta.ENVIAR)
        }

        if (participanteHojaRuta.hojaRuta.estado === EstadoHojaRuta.NUEVO) {
          accionesHR = {
            ...accionesHR,
            editor: [PermisosEditorHojaRuta.GUARDAR],
          }
        }
      }
    }

    return accionesHR
  }

  async cerrarHojaRuta(
    idHojaRuta: string,
    motivoCierre: string,
    realizarAccionComo: RealizarAccionComo | undefined,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const { participanteSeleccionado } = this.obtenerParticipanteAuditoria(
      'para cerrar la hoja de ruta',
      participante,
      realizarAccionComo
    )

    const op = async (transaction: EntityManager) => {
      const { participanteAuditoria, hojaRuta } =
        await this.verificarParticipanteEnHojaRuta(
          idHojaRuta,
          participante,
          realizarAccionComo,
          usuarioAuditoria,
          transaction
        )

      if (
        hojaRuta.estado !== EstadoHojaRuta.EN_PROCESO &&
        hojaRuta.estado !== EstadoHojaRuta.CREADO
      ) {
        throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_CERRABLE)
      }

      if (!participanteAuditoria.estaConmigo) {
        throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_BANDEJA)
      }

      const documentosHojaRuta =
        await this.hojaRutaDocumentoRepositorio.buscarDocumentosHojaRuta(
          idHojaRuta,
          transaction
        )

      const estadosDocumentosPendientes = [
        EstadoDocumento.PENDIENTE_ASOCIACION,
        // EstadoDocumento.BORRADOR,
        EstadoDocumento.EN_REVISION,
        // EstadoDocumento.OBSERVADO,
        // EstadoDocumento.REVISADO,
        // EstadoDocumento.ASOCIACION_RECHAZADA,
      ]

      const documentosPendientes = documentosHojaRuta.filter((doc) => {
        return (
          estadosDocumentosPendientes.includes(
            doc.documento.estado as EstadoDocumento
          ) &&
          (doc.estado === EstadoHojaRutaDocumento.PENDIENTE ||
            doc.estado === EstadoHojaRutaDocumento.ACTIVO ||
            doc.estado === EstadoHojaRutaDocumento.RECHAZADO)
        )
      })

      if (documentosPendientes?.length > 0) {
        throw new PreconditionFailedException(
          `No se puede cerrar la hoja de ruta con cite ${hojaRuta.cite.cite}, debido a que existen documentos pendientes de revisión.`
        )
      }

      await this.actualizarHojaRuta(
        idHojaRuta,
        {
          estado: EstadoHojaRuta.CERRADO,
          idUsuarioCierre: usuarioAuditoria,
          idCargoCierre:
            participanteSeleccionado.tipo === ParamTipoParticipanteHR.CARGO
              ? participanteSeleccionado.idTipo
              : undefined,
          fechaCierre: dayjs().toDate(),
          motivoCierre: motivoCierre,
        },
        usuarioAuditoria,
        transaction
      )

      const participanteHojaRuta =
        await this.participanteHojaRutaRepositorio.buscarParticipantePorHojaRuta(
          idHojaRuta,
          {
            tipo: participante.tipo,
            ids: [participanteSeleccionado.idTipo],
            idUsuario: usuarioAuditoria,
          },
          transaction
        )

      if (!participanteHojaRuta) {
        throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_BANDEJA)
      }

      // ACTUALIZAMOS LA TAREA DEL PARTICIPANTE ACTUAL
      await this.participanteHojaRutaRepositorio.actualizarParticipante(
        participanteHojaRuta.id,
        {
          tareasHojaRuta: {
            pendientes: [],
            ultimaTareaCompletada:
              motivoCierre === JustificacionCierreHRAgrupacion
                ? TareasCompletadasEnum.AGRUPE_LA_HOJA_RUTA
                : TareasCompletadasEnum.CERRE_HOJA_RUTA,
            documentosEnRevision: [],
          },
          bandeja: ParamBandeja.HOJAS_RUTA_ATENDIDAS,
        },
        usuarioAuditoria,
        transaction
      )

      return idHojaRuta
    }

    return transaction ? await op(transaction) : await this.runTransaction(op)
  }

  async agruparHojaRuta(
    idHojaRutaPrincipal: string,
    hojaRutaAgruparList: string[],
    idDerivacion: string,
    realizarAccionComo: RealizarAccionComo | undefined,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const op = async (transaction: EntityManager) => {
      for (const idHojaRuta of hojaRutaAgruparList) {
        const hojaRuta = await this.hojaRutaRepositorio.buscarPorId(
          idHojaRuta,
          transaction
        )

        if (!hojaRuta || hojaRuta.estado !== EstadoHojaRuta.EN_PROCESO) {
          throw new NotFoundException(Messages.HOJA_RUTA_NOT_FOUND)
        }

        const hojaRutaAgrupada =
          await this.agrupacionHojaRutaRepositorio.buscarHojaRutaAgrupada(
            idHojaRuta,
            transaction
          )

        if (
          hojaRutaAgrupada &&
          hojaRutaAgrupada.idHojaRuta !== idHojaRutaPrincipal
        ) {
          throw new PreconditionFailedException(
            `La hoja de ruta con cite ${hojaRuta.cite?.cite} ya fue agrupada anteriormente a otra hoja de ruta.`
          )
        }

        // cerramos la hoja de ruta (cambiamos la bandeja a atendidas)
        await this.cerrarHojaRuta(
          idHojaRuta,
          JustificacionCierreHRAgrupacion,
          realizarAccionComo,
          participante,
          usuarioAuditoria,
          transaction
        )

        if (
          hojaRutaAgrupada &&
          hojaRutaAgrupada.idHojaRuta === idHojaRutaPrincipal
        ) {
          continue
        }

        // creamos la referencia de la hoja de ruta asociada
        await this.agrupacionHojaRutaRepositorio.crear(
          {
            idHojaRuta: idHojaRutaPrincipal,
            idDerivacion: idDerivacion,
            idHojaRutaFinalizada: idHojaRuta,
          },
          usuarioAuditoria,
          transaction
        )
      }
    }

    return transaction ? await op(transaction) : await this.runTransaction(op)
  }

  async reabrirHojaRuta(
    idHojaRuta: string,
    datos: ReabrirHojaRutaDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const { idTipoParticipante } = this.obtenerParticipanteAuditoria(
      'para reabrir la hoja de ruta',
      participante,
      datos.realizarAccionComo
    )

    const op = async (transaction: EntityManager) => {
      const hojaRuta = await this.hojaRutaRepositorio.buscarPorId(
        idHojaRuta,
        transaction
      )

      if (!hojaRuta || hojaRuta.estado !== EstadoHojaRuta.CERRADO) {
        throw new NotFoundException(Messages.HOJA_RUTA_NOT_FOUND)
      }

      const participanteCerroHojaRuta =
        hojaRuta.idUsuarioCierre === usuarioAuditoria

      if (!participanteCerroHojaRuta) {
        throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_REABRIR)
      }

      if (
        participante.tipo === ParamTipoParticipanteHR.CARGO &&
        idTipoParticipante !== hojaRuta.idCargoCierre
      ) {
        throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_REABRIR)
      }

      const hojaRutaAgrupada =
        await this.agrupacionHojaRutaRepositorio.buscarHojaRutaAgrupada(
          idHojaRuta,
          transaction
        )

      if (hojaRutaAgrupada) {
        throw new PreconditionFailedException(
          `No se puede reabrir la hoja de ruta debido a que esta fue agrupada.`
        )
      }

      const buscarParticipacionUsuario =
        await this.participanteHojaRutaRepositorio.buscarParticipantePorHojaRuta(
          idHojaRuta,
          {
            tipo: participante.tipo,
            ids: [idTipoParticipante],
            idUsuario: usuarioAuditoria,
          },
          transaction
        )

      if (!buscarParticipacionUsuario) {
        throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_BANDEJA)
      }

      await this.participanteHojaRutaRepositorio.actualizarParticipante(
        buscarParticipacionUsuario.id,
        {
          estaConmigo: true,
          bandeja: ParamBandeja.HOJAS_RUTA_PENDIENTES,
          tareasHojaRuta: {
            pendientes: [],
            ultimaTareaCompletada: null,
            documentosEnRevision: [],
          },
        },
        usuarioAuditoria,
        transaction
      )

      await this.actualizarHojaRuta(
        idHojaRuta,
        {
          fechaCierre: null,
          idUsuarioCierre: null,
          idCargoCierre: null,
          motivoCierre: null,
          estado: EstadoHojaRuta.EN_PROCESO,
          idUsuarioReapertura: usuarioAuditoria,
          idCargoReapertura:
            participante.tipo === ParamTipoParticipanteHR.CARGO
              ? idTipoParticipante
              : undefined,
          fechaReapertura: dayjs().toDate(),
          motivoReapertura: datos.justificacion,
        },
        usuarioAuditoria,
        transaction
      )
    }

    return transaction ? await op(transaction) : await this.runTransaction(op)
  }

  obtenerNombreParticipanteDerivacion(
    tipoParticipante: ParamTipoParticipanteHR,
    derivacion: Derivacion
  ) {
    let valorNombreParticipante: string
    let nombreUsuarioAtencion: string

    switch (tipoParticipante) {
      case ParamTipoParticipanteHR.CARGO:
        valorNombreParticipante = UtilService.armarNombreCargoAsignado({
          tituloCargo: derivacion.participanteTipoCargo?.nombre || '',
          esInterino: derivacion.participanteInterino,
        })
        nombreUsuarioAtencion = UtilService.armarNombreCompleto(
          derivacion.usuarioAtencion.persona
        )
        break
      case ParamTipoParticipanteHR.VENTANILLA:
        {
          const nombreUsuario = derivacion.usuarioAtencion
            ? UtilService.armarNombreCompleto(
                derivacion.usuarioAtencion.persona
              )
            : null

          const nombreVentanilla =
            derivacion.participanteTipoVentanilla?.nombre || ''

          valorNombreParticipante = nombreUsuario
            ? nombreVentanilla
            : UtilService.capitalizarPrimerasLetras(
                ParamTipoParticipanteHR.VENTANILLA
              )
          nombreUsuarioAtencion = nombreUsuario || nombreVentanilla
        }
        break
      case ParamTipoParticipanteHR.USUARIO:
        nombreUsuarioAtencion = UtilService.armarNombreCompleto(
          derivacion.usuarioAtencion.persona
        )
        valorNombreParticipante = UtilService.capitalizarPrimerasLetras(
          ParamTipoParticipanteHR.USUARIO
        )
        break
      case ParamTipoParticipanteHR.ENTIDAD: {
        const nombreUsuario = derivacion.usuarioAtencion
          ? UtilService.armarNombreCompleto(derivacion.usuarioAtencion.persona)
          : null
        const nombreEntidad = derivacion.participanteTipoEntidad?.nombre || ''

        valorNombreParticipante = nombreUsuario
          ? nombreEntidad
          : UtilService.capitalizarPrimerasLetras(
              ParamTipoParticipanteHR.ENTIDAD.replace('_', ' ')
            )
        nombreUsuarioAtencion = nombreUsuario || nombreEntidad
        break
      }
      case ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA:
        {
          const nombreUsuario = derivacion.usuarioAtencion
            ? UtilService.armarNombreCompleto(
                derivacion.usuarioAtencion.persona
              )
            : null

          const nombreGestor =
            derivacion.participanteTipoGestorCorrespondencia?.nombre || ''

          valorNombreParticipante = nombreUsuario
            ? nombreGestor
            : UtilService.capitalizarPrimerasLetras(
                ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA.replace('_', ' ')
              )
          nombreUsuarioAtencion = nombreUsuario || nombreGestor
        }
        break
      default:
        valorNombreParticipante = ''
        nombreUsuarioAtencion = ''
        break
    }

    return {
      valorNombreParticipante,
      nombreUsuarioAtencion: nombreUsuarioAtencion,
    }
  }

  private armarDatoDerivado(
    valorDerivacion: ParticipanteDerivacionJSON,
    estadoHojaRuta: EstadoHojaRuta,
    parametricasPrioridad: {
      codigo: string
      descripcion: string
    }[]
  ) {
    const fechaAtencion = valorDerivacion.tiempoAtencion
      ? dayjs(valorDerivacion.tiempoAtencion).toDate()
      : null
    const tiempoAtencion = UtilService.obtenerTiempoDeAtencion(fechaAtencion)
    const colorPrioridad = parametricasPrioridad.find(
      (item) => item.codigo === valorDerivacion.prioridad
    )?.descripcion

    const valorDerivado: ValorDerivadoDto = {
      proveido: valorDerivacion.proveido,
      tiempoAtencion:
        estadoHojaRuta === EstadoHojaRuta.EN_PROCESO ? tiempoAtencion : null,
      nombrePersona: valorDerivacion.participante.nombrePersona,
      tipoParticipante: valorDerivacion.participante.tipo,
      nombreParticipante: valorDerivacion.participante.titulo,
      fechaDerivacion: dayjs(valorDerivacion.fechaDerivacion).format(
        'DD/MM/YYYY'
      ),
      ...(valorDerivacion.prioridad && {
        prioridad: {
          codigo: valorDerivacion.prioridad || undefined,
          color: colorPrioridad || '',
        },
      }),
    }
    return valorDerivado
  }
}
