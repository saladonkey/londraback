import { BaseService } from '../../../../common/base'
import {
  DatosParticipanteType,
  ParticipanteAuditoria,
} from '../../../../common/dto/abstract-controller.dto'
import { EntityManager } from 'typeorm'
import {
  HojaRutaService,
  ParticipanteHojaRutaService,
} from '../../hojas-ruta/service'
import {
  ComponentesDocumentoService,
  DocumentoService,
  SolicitudExternaEntradaService,
} from '../../documentos/service'
import {
  ActualizarAsuntoHojaRutaDto,
  AgruparHojaRutaDto,
  AsignarEtiquetaDto,
  CrearHojaRutaDocumentoDto,
  DatosArchivarHojaRutaDto,
  FiltroListarDestinatariosDto,
  TransferirTitularHrDto,
} from '../dto'
import {
  GrupoParam,
  ParamBandeja,
  ParamPrioridadDerivacion,
  ParamSolicitante,
  ParamTipoAsignacionCargo,
  ParamTipoParticipacionDoc,
  ParamTipoParticipanteHR,
} from '../../../../common/constants/parametro.enum'
import { DerivacionService } from '../../derivaciones/service'
import {
  forwardRef,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
  PreconditionFailedException,
} from '@nestjs/common'
import {
  DerivacionesUsuarioHojaRutaDto,
  DocumentoInfo,
  HojaRutaAgrupadaDto,
  HojaRutaInfo,
  TipoParticipanteDto,
  ValorVentanillaRecepcionDto,
} from '../../bandeja-documentos/dto'
import { Messages } from '../../../../common/constants/response-messages'
import {
  EstadoHojaRuta,
  EstadoHojaRutaDocumento,
  EstadoParticipanteHojaRuta,
  OrigenHojaRuta,
  RealizarAccionComo,
} from '../../hojas-ruta/constant'
import { DerivarHojaRutaDto } from '../../solicitudes-ventanilla/dto'
import { DerivacionesHojaRutaDto } from '../../derivaciones/dto'
import { PermisosConfiguracionesService } from '../../../admin/permisos-derivacion/service'
import { TipoPermisosDerivacionEnum } from '../../../admin/permisos-derivacion/constant'
import dayjs from 'dayjs'
import { OrigenCite } from '../../gestor-cites/constant'
import {
  CrearParticipanteDocDto,
  DatosPlantillaDocumentoDto,
} from '../../documentos/dto'
import { CrearAsociarDocumentoHrDto } from '../dto/crear-asociar-documento-hr.dto'
import { ArchivoAdjuntoDocumentoInfo } from '../../bandeja-documentos/dto/detalle-documento.dto'
import {
  ConfigDocJSON,
  DescargasPendientesSolicitudExternaEntrada,
  EstadoDocumento,
  TipoCreacionDocumento,
} from '../../documentos/constant'
import {
  CerrarHojaRutaDto,
  DesarchivarHojaRutaDto,
  FiltroHojasRutaDto,
  ParticipanteCierreDto,
  ReabrirHojaRutaDto,
} from '../../hojas-ruta/dto'
import { ConsultaUsuarioInternoService } from '../../../admin/usuarios-internos/service'
import { UtilService } from '../../../../common/lib/util.service'
import { PlantillaService } from '../../../admin/plantillas/service'
import { EstadoPlantilla } from '../../../admin/plantillas/constant'
import { FileService } from '../../../../common/lib/file.service'
import { EstadoDerivacion } from '../../derivaciones/constant'
import {
  ItemTareasHojaRutaType,
  TareasHojaRutaEnum,
} from '../../hojas-ruta/types'
import {
  ValorDerivadoDto,
  ValorPrioridadDto,
} from '../../bandeja-documentos/dto/detalle-hoja-ruta.dto'
import { PermisosDocumentoTablaEnum } from '../../bandeja-documentos/types'
import {
  MENSAJE_DOCUMENTO_SIN_CITE,
  MENSAJE_HOJA_RUTA_SIN_CITE,
  NOMBRE_USUARIO_SISTEMA,
  ProveidosFijos,
  STORAGE_NFS_PATH_ADJUNTOS,
} from '../../../../common/constants'
import { ParametroService } from '../../../parametricas/service'
import { UsuarioCargoEstado } from '../../../admin/cargos/constant'
import { ESTADO_DOCUMENTOS_PENDIENTES_HOJA_RUTA_TRANSFERENCIA } from '../../../admin/transferencias/constant'
import { TransferenciaService } from '../../../admin/transferencias/service/transfrencias.service'
import { HojaRuta } from '../../hojas-ruta/entity'
import { ComisionUsuarioService } from '../../../admin/organismos/service'
import { VALOR_CITE_HOJA_RUTA } from '../../../componentes/cite/types'
import { EtiquetasService } from '../../etiquetas/service'
import { CompartirHojaRutaService } from '../../../compartidos/service'
import { PermisosTablaHojaRuta } from '../types'
import { VerificaAccesoHojaRutaService } from './verifica-acceso-hoja-ruta.service'
import { UsuarioCargoService } from '../../../admin/cargos/service'
import { NidoLondrasService } from '../../../../core/external-services/nido-londras/nido-londras.service'
import { BaseException } from '../../../../core/logger'

@Injectable()
export class BandejaHojaRutaService extends BaseService {
  constructor(
    private hojaRutaServicio: HojaRutaService,
    private participanteHojaRutaServicio: ParticipanteHojaRutaService,
    private documentoServicio: DocumentoService,
    private derivacionServicio: DerivacionService,
    private permisosConfiguracionesServicio: PermisosConfiguracionesService,
    private consultaUsuarioInterno: ConsultaUsuarioInternoService,
    private plantillaServicio: PlantillaService,
    private componentesDocumentoService: ComponentesDocumentoService,
    private parametrosServicio: ParametroService,
    @Inject(forwardRef(() => TransferenciaService))
    private transferenciaServicio: TransferenciaService,
    private comisionUsuarioServicio: ComisionUsuarioService,
    private etiquetasServicio: EtiquetasService,
    private compartirHojaRutaServicio: CompartirHojaRutaService,
    private verificaAccesoHojaRutaServicio: VerificaAccesoHojaRutaService,
    private usuarioCargoServicio: UsuarioCargoService,
    private solicitudExternaEntradaServicio: SolicitudExternaEntradaService,
    private nidoLondrasServicio: NidoLondrasService
  ) {
    super()
  }

  async listarHojasRutaPendientes(
    filtro: FiltroHojasRutaDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string
  ) {
    const idsCargos = await this.usuarioCargoServicio.obtenerTodosCargosUsuario(
      usuarioAuditoria,
      participante.tipo,
      filtro.realizarAccionComo
    )

    return await this.hojaRutaServicio.listarHojasRutaPendientes(
      idsCargos,
      filtro,
      participante,
      usuarioAuditoria
    )
  }

  async listarHojasRutaAtendidas(
    filtro: FiltroHojasRutaDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string
  ) {
    const idsCargos = await this.usuarioCargoServicio.obtenerTodosCargosUsuario(
      usuarioAuditoria,
      participante.tipo,
      filtro.realizarAccionComo
    )

    return await this.hojaRutaServicio.listarHojasRutaAtendidas(
      idsCargos,
      filtro,
      participante,
      usuarioAuditoria
    )
  }

  async listarHojasRutaArchivadas(
    filtro: FiltroHojasRutaDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string
  ) {
    const idsCargos = await this.usuarioCargoServicio.obtenerTodosCargosUsuario(
      usuarioAuditoria,
      participante.tipo,
      filtro.realizarAccionComo
    )

    return await this.hojaRutaServicio.listarHojasRutaArchivadas(
      idsCargos,
      filtro,
      participante,
      usuarioAuditoria
    )
  }

  async listarDestinatarios(
    filtros: FiltroListarDestinatariosDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string
  ) {
    const tipoParticipante: TipoPermisosDerivacionEnum =
      UtilService.obtenerTipoParticipante(participante.tipo)
    const { idTipoParticipante } = this.obtenerParticipanteAuditoria(
      'para listar destinatarios',
      participante,
      filtros.realizarAccionComo
    )

    const comision =
      participante.tipo === ParamTipoParticipanteHR.CARGO
        ? await this.comisionUsuarioServicio.obtenerComisionActiva(
            usuarioAuditoria
          )
        : null

    const idOrganismoComision = comision?.idOrganismo
    return await this.permisosConfiguracionesServicio.opcionesDerivacionPorTipo(
      [idTipoParticipante],
      tipoParticipante,
      usuarioAuditoria,
      idOrganismoComision,
      filtros.filtro
    )
  }

  async derivarHojaRuta(
    idHojaRuta: string,
    datos: DerivarHojaRutaDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    if (datos.derivaciones.length === 0) {
      throw new PreconditionFailedException(
        'No se ha seleccionado ningún destinatario para la derivación'
      )
    }

    const { idTipoParticipante } = this.obtenerParticipanteAuditoria(
      'para derivar la hoja de ruta',
      participante,
      datos.realizarAccionComo
    )

    const op = async (transaction: EntityManager) => {
      await this.consultaUsuarioInterno.verificarCargoActivoUsuario(
        usuarioAuditoria,
        idTipoParticipante,
        'derivar la hoja de ruta',
        transaction
      )
      const hojaRuta =
        await this.hojaRutaServicio.obtenerDetallePorParticipante(
          idHojaRuta,
          {
            tipo: participante.tipo,
            ids: [idTipoParticipante],
          },
          usuarioAuditoria
        )

      if (!hojaRuta)
        throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_FOUND)

      if (!hojaRuta.idCite) {
        throw new PreconditionFailedException(
          'No se puede derivar una hoja de ruta que no tenga cite'
        )
      }

      const participanteHojaRuta = hojaRuta.participantes.find(
        (part) =>
          part.idTipoParticipante === idTipoParticipante &&
          part.tipoParticipante === participante.tipo &&
          part.idUsuario === usuarioAuditoria
      )

      if (!participanteHojaRuta) {
        throw new PreconditionFailedException(
          'El usuario no tiene permisos para derivar la hoja de ruta'
        )
      }

      if (participanteHojaRuta.derivacionAutomaticaConfigurada) {
        throw new PreconditionFailedException(
          'No se puede derivar la hoja de ruta, ya que tiene una derivación automática configurada'
        )
      }

      const documentosPendientes = hojaRuta.hojaRutaDocList.filter(
        (doc) =>
          (doc.estado === EstadoHojaRutaDocumento.ACTIVO &&
            (doc.documento.estado === EstadoDocumento.BORRADOR ||
              doc.documento.estado === EstadoDocumento.OBSERVADO ||
              doc.documento.estado === EstadoDocumento.EN_REVISION)) ||
          (doc.documento.estado === EstadoDocumento.PENDIENTE_ASOCIACION &&
            doc.estado === EstadoHojaRutaDocumento.PENDIENTE)
      )

      if (documentosPendientes.length > 0) {
        throw new PreconditionFailedException(
          'No se puede derivar una hoja de ruta que tenga documentos pendientes.'
        )
      }

      let documentoPrincipalHRCopia: undefined | string = undefined
      if (hojaRuta.cite.copia && !hojaRuta.hojaRutaDocList[0]?.documento) {
        // BUSCAMOS LA ULTIMA DERIVACIÓN DE UNA COPIA PARA OBTENER EL DOCUMENTO PRINCIPAL
        const ultimaDerivacion =
          await this.derivacionServicio.obtenerUltimaDerivacion(
            idHojaRuta,
            transaction
          )
        if (!ultimaDerivacion) {
          throw new PreconditionFailedException(Messages.DERIVACION_NOT_FOUND)
        }

        documentoPrincipalHRCopia = ultimaDerivacion.idDocumentoPrincipal
      }

      const derivaciones: DerivacionesHojaRutaDto[] = datos.derivaciones.map(
        (derivacion) => {
          const documentosOrdenadosPorId = hojaRuta.hojaRutaDocList.sort(
            (a, b) => {
              return Number(a.id) - Number(b.id)
            }
          )

          const documentoPrincipal = derivacion.idDocumentoPrincipal
            ? derivacion.idDocumentoPrincipal
            : documentosOrdenadosPorId[0]?.documento.id ||
              documentoPrincipalHRCopia

          if (!documentoPrincipal) {
            throw new PreconditionFailedException(
              'No se ha encontrado un documento principal para la derivación'
            )
          }

          return {
            destinatario: {
              idTipo: derivacion.destinatario.idTipo,
              tipo: derivacion.destinatario.tipo,
              cargoInterino: derivacion.destinatario.cargoInterino,
              idUsuario: derivacion.destinatario.idUsuario || null,
              nombre: derivacion.destinatario.nombre,
              titulo: derivacion.destinatario.titulo,
              fotoPerfil: derivacion.destinatario.fotoPerfil || null,
              genero: derivacion.destinatario.genero || null,
            },
            proveido: derivacion.proveido,
            prioridad: derivacion.prioridad,
            otroProveido: derivacion.otroProveido,
            plazoAtencion: derivacion.plazoAtencion
              ? dayjs(derivacion.plazoAtencion).endOf('day').toDate()
              : undefined,
            tipoDerivacion: derivacion.tipoDerivacion,
            idDocumentoPrincipal: documentoPrincipal,
            idUsuarioAtencion:
              derivacion.destinatario.tipo === ParamTipoParticipanteHR.CARGO
                ? derivacion.destinatario.idUsuario
                : null,
          }
        }
      )

      const { hojasRutaDerivadas } =
        await this.derivacionServicio.derivarHojaRuta(
          derivaciones,
          idHojaRuta,
          participante,
          datos.realizarAccionComo,
          OrigenCite.INTERNO,
          usuarioAuditoria,
          transaction
        )

      if (datos.referencias && datos.referencias?.length > 0) {
        await this.hojaRutaServicio.crearReferenciasHojaRuta(
          datos.referencias,
          idHojaRuta,
          usuarioAuditoria,
          transaction
        )
      }

      return {
        hojasRutaDerivadas,
      }
    }

    return transaction
      ? await op(transaction)
      : await this.hojaRutaServicio.runTransaction(op)
  }

  private async obtenerDetalleCompartido(
    idHojaRuta: string
  ): Promise<HojaRutaInfo> {
    const hojaRuta =
      await this.hojaRutaServicio.obtenerDetalleCompartido(idHojaRuta)

    if (!hojaRuta) {
      throw new NotFoundException(
        'La hoja de ruta solicitada no se encuentra disponible'
      )
    }

    let citeHojaRutaPadre: string | undefined = undefined
    if (hojaRuta.cite?.copia) {
      citeHojaRutaPadre = hojaRuta.hojaRutaPadre?.cite?.cite
    }

    const ultimaDerivacion =
      await this.derivacionServicio.obtenerUltimaDerivacion(idHojaRuta)

    let idDocPrincipalHR = ultimaDerivacion?.idDocumentoPrincipal

    if (hojaRuta.cite?.copia) {
      const derivacionInicial =
        await this.derivacionServicio.obtenerDerivacionInicial(idHojaRuta)

      if (derivacionInicial) {
        idDocPrincipalHR = derivacionInicial.idDocumentoPrincipal
      }
    }

    // CERRADO POR
    let cerradoPor: ParticipanteCierreDto | undefined = undefined

    if (hojaRuta.estado === EstadoHojaRuta.CERRADO) {
      cerradoPor = {
        nombrePersona: hojaRuta.usuarioCierre?.persona
          ? UtilService.armarNombreCompleto(hojaRuta.usuarioCierre?.persona)
          : '',
        nombreParticipante: hojaRuta.cargoCierre?.nombre,
        fecha: dayjs(hojaRuta.fechaCierre).format('YYYY-MM-DD'),
        motivoCierre: hojaRuta.motivoCierre,
      }
    }

    // AGRUPADA EN
    let hojaRutaAgrupadaEn: HojaRutaAgrupadaDto | undefined = undefined
    if (hojaRuta.estado === EstadoHojaRuta.CERRADO) {
      const busquedaAgrupacion =
        await this.hojaRutaServicio.buscarHojaRutaAgrupada(hojaRuta.id)
      if (busquedaAgrupacion) {
        hojaRutaAgrupadaEn = {
          id: busquedaAgrupacion.hojaRuta.id,
          cite: busquedaAgrupacion.hojaRuta.cite?.cite,
          fechaAgrupacion: dayjs(busquedaAgrupacion.fechaCreacion).format(
            'YYYY-MM-DD'
          ),
        }
      }
    }

    // HOJAS RUTA AGRUPADAS
    const hojasRutaAgrupadas =
      await this.hojaRutaServicio.buscarAgrupacionesHojaRuta(hojaRuta.id)

    // REFERENCIAS
    const referenciasHojaRuta =
      await this.hojaRutaServicio.buscarReferenciasHojaRuta(hojaRuta.id)

    const resultado: HojaRutaInfo = {
      accionesPermitidas: {
        tabla: [PermisosTablaHojaRuta.VER, PermisosTablaHojaRuta.SEGUIMIENTO],
        visor: [],
        editor: [],
      },
      asunto: hojaRuta.asunto,
      cite: hojaRuta.cite?.cite,
      derivacionesRealizadas: [],
      citeHojaRutaPadre,
      esCopia: !!citeHojaRutaPadre,
      estado: hojaRuta.estado as EstadoHojaRuta,
      etiquetas: [],
      id: hojaRuta.id,
      idDocumentoPrincipal: idDocPrincipalHR || '0',
      origenHojaRuta:
        hojaRuta.origen === OrigenHojaRuta.INTERNO
          ? 'HOJA DE RUTA INTERNA'
          : hojaRuta.origen === OrigenHojaRuta.EXTERNO_DIGITAL
            ? 'HOJA DE RUTA EXTERNA DIGITAL'
            : 'HOJA DE RUTA EXTERNA',
      datosSolicitante: {
        nombrePersona: hojaRuta.datosSolicitante.nombrePersona,
        solicitante:
          hojaRuta.datosSolicitante.solicitante ===
          ParamSolicitante.USUARIO_INTERNO
            ? 'Usuario'
            : 'Remitente',
        tipoPersona:
          hojaRuta.datosSolicitante.solicitante ===
          ParamSolicitante.ENTIDAD_PUBLICA
            ? 'Persona juridica'
            : hojaRuta.datosSolicitante.solicitante ===
                ParamSolicitante.ENTIDAD_PRIVADA
              ? 'Entidad privada'
              : hojaRuta.datosSolicitante.solicitante ===
                  ParamSolicitante.PERSONA_NATURAL
                ? 'Persona natural'
                : 'Usuario interno',
        fechaCreacion: UtilService.formatoFecha(hojaRuta.fechaCreacion),
        titulo: hojaRuta.datosSolicitante.titulo,
      },
      cerradoPor,
      hojaRutaAgrupadaEn,
      hojasRutaAgrupadas:
        hojasRutaAgrupadas?.map((item) => ({
          id: item.idHojaRutaFinalizada,
          fechaAgrupacion: dayjs(item.fechaCreacion).format('YYYY-MM-DD'),
          cite: item.hojaRutaFinalizada?.cite?.cite,
        })) || undefined,
      referencias:
        referenciasHojaRuta?.map((ref) => ({
          cite: ref.hojaRutaReferencia?.cite?.cite,
          id: ref.hojaRutaReferencia?.id,
        })) || undefined,
    }
    return resultado
  }

  async obtenerDetalle(
    idHojaRuta: string,
    datos: TipoParticipanteDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string
  ): Promise<HojaRutaInfo> {
    await this.verificaAccesoHojaRutaServicio.verificaAccesoPorIdHojaRuta(
      idHojaRuta,
      {
        mensajeError:
          'No tiene permisos suficientes para ver el detalle de esta hoja de ruta',
      },
      usuarioAuditoria,
      participante,
      datos.realizarAccionComo
    )

    // EN CASO DE SER CARGO, DEVUELVE TODOS LOS IDS CARGOS QUE TUVO O TIENE el usuarioAuditoria
    let idsTipoParticipante: string[] = []

    if (participante.tipo === ParamTipoParticipanteHR.CARGO) {
      idsTipoParticipante =
        await this.usuarioCargoServicio.obtenerTodosCargosUsuario(
          usuarioAuditoria,
          participante.tipo,
          datos.realizarAccionComo
        )
    } else {
      const { participanteSeleccionado } = this.obtenerParticipanteAuditoria(
        'para obtener el detalle de la hoja de ruta',
        participante,
        datos.realizarAccionComo
      )
      idsTipoParticipante = [participanteSeleccionado.idTipo]
    }

    const hojaRuta = await this.hojaRutaServicio.obtenerDetallePorParticipante(
      idHojaRuta,
      {
        tipo: participante.tipo,
        ids: idsTipoParticipante,
      },
      usuarioAuditoria
    )

    if (!hojaRuta) {
      const existeHojaRutaCompartida =
        await this.compartirHojaRutaServicio.existeHojaRutaCompartida(
          idHojaRuta,
          usuarioAuditoria
        )
      if (existeHojaRutaCompartida) {
        return await this.obtenerDetalleCompartido(idHojaRuta)
      }
      throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_FOUND)
    }

    let ventanillaRecepcion: ValorVentanillaRecepcionDto | undefined = undefined

    if (
      [
        ParamTipoParticipanteHR.VENTANILLA,
        ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA,
      ].includes(participante.tipo) &&
      hojaRuta.solicitante !== ParamSolicitante.USUARIO_INTERNO
    ) {
      if (
        [
          ParamTipoParticipanteHR.VENTANILLA,
          ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA,
        ].includes(hojaRuta.datosOrigen.tipoParticipante)
      ) {
        ventanillaRecepcion = {
          nombre: hojaRuta.datosOrigen.titulo,
          usuario: hojaRuta.datosOrigen.nombre,
          fecha: dayjs(
            hojaRuta.origen === OrigenHojaRuta.EXTERNO_DIGITAL
              ? hojaRuta.fechaSolicitud
              : hojaRuta.fechaCreacion
          ).format('YYYY-MM-DD HH:mm:ss'),
        }
      }
    }

    const ultimaDerivacion =
      await this.derivacionServicio.obtenerUltimaDerivacion(idHojaRuta)

    if (!ultimaDerivacion) {
      throw new PreconditionFailedException(Messages.DERIVACION_NOT_FOUND)
    }

    const idDocumentoPrincipal = ultimaDerivacion.idDocumentoPrincipal

    const participanteHojaRuta = hojaRuta.participantes.find(
      (part) =>
        idsTipoParticipante.includes(part.idTipoParticipante) &&
        part.tipoParticipante === participante.tipo
    )

    let valorDerivadoPor: ValorDerivadoDto | undefined = undefined

    if (participanteHojaRuta && participanteHojaRuta.derivadoPor) {
      const derivadoPor = participanteHojaRuta.derivadoPor
      let tiempoAtencion: {
        titulo: string
        color: string
      } | null = null
      if (
        participanteHojaRuta?.estaConmigo &&
        derivadoPor.fechaDerivacion &&
        derivadoPor.tiempoAtencion
      ) {
        const fechaAtencion = derivadoPor.tiempoAtencion
          ? dayjs(derivadoPor.tiempoAtencion).toDate()
          : null
        tiempoAtencion = UtilService.obtenerTiempoDeAtencion(fechaAtencion)
      }

      let valorPrioridad: ValorPrioridadDto | undefined = undefined
      if (derivadoPor.prioridad) {
        const parametricasPrioridad =
          await this.parametrosServicio.buscarParametrosPorGrupo(
            GrupoParam.PRIORIDAD_DERIVACION
          )

        valorPrioridad = {
          codigo:
            (derivadoPor.prioridad as ParamPrioridadDerivacion) || undefined,
          color: parametricasPrioridad.find(
            (item) => item.codigo === derivadoPor.prioridad
          )?.descripcion,
        }
      }

      valorDerivadoPor = {
        prioridad: valorPrioridad,
        proveido: derivadoPor.proveido,
        tiempoAtencion:
          hojaRuta.estado === EstadoHojaRuta.EN_PROCESO ? tiempoAtencion : null,
        nombrePersona:
          derivadoPor.participante.nombrePersona === NOMBRE_USUARIO_SISTEMA
            ? derivadoPor.participante.titulo
            : derivadoPor.participante.nombrePersona,
        tipoParticipante: derivadoPor.participante.tipo,
        nombreParticipante:
          derivadoPor.participante.nombrePersona === NOMBRE_USUARIO_SISTEMA
            ? ''
            : derivadoPor.participante.titulo,
        fechaDerivacion: dayjs(derivadoPor.fechaDerivacion).format(
          'YYYY-MM-DD'
        ),
        srcFoto: derivadoPor.participante?.fotoPerfil
          ? UtilService.armarURLSegura(
              String(process.env.URL_BACKEND),
              `storage/foto-perfil`,
              derivadoPor.participante.fotoPerfil
            )
          : undefined,
        genero: derivadoPor.participante?.genero,
      }
    }

    let valorDerivadoA: ValorDerivadoDto | undefined = undefined
    if (participanteHojaRuta && participanteHojaRuta?.derivadoA) {
      const derivadoA = participanteHojaRuta.derivadoA
      const fechaAtencion = derivadoA.tiempoAtencion
        ? dayjs(derivadoA.tiempoAtencion).toDate()
        : null
      const tiempoAtencion = UtilService.obtenerTiempoDeAtencion(fechaAtencion)

      valorDerivadoA = {
        prioridad: undefined,
        proveido: derivadoA.proveido,
        tiempoAtencion: tiempoAtencion,
        nombrePersona: derivadoA.participante.nombrePersona,
        tipoParticipante: derivadoA.participante.tipo,
        nombreParticipante: derivadoA.participante.titulo,
        fechaDerivacion: dayjs(derivadoA.fechaDerivacion).format('YYYY-MM-DD'),
        srcFoto: derivadoA.participante.fotoPerfil
          ? UtilService.armarURLSegura(
              String(process.env.URL_BACKEND),
              `storage/foto-perfil`,
              derivadoA.participante.fotoPerfil
            )
          : undefined,
        genero: derivadoA.participante.genero,
      }
    }

    let cerradoPor: ParticipanteCierreDto | undefined = undefined

    if (hojaRuta.estado === EstadoHojaRuta.CERRADO) {
      cerradoPor = {
        nombrePersona:
          participante.tipo === ParamTipoParticipanteHR.USUARIO ||
          participante.tipo === ParamTipoParticipanteHR.ENTIDAD
            ? hojaRuta.cargoCierre?.nombre
            : hojaRuta.usuarioCierre?.persona
              ? UtilService.armarNombreCompleto(hojaRuta.usuarioCierre?.persona)
              : '',
        nombreParticipante:
          participante.tipo === ParamTipoParticipanteHR.USUARIO ||
          participante.tipo === ParamTipoParticipanteHR.ENTIDAD
            ? hojaRuta.cargoCierre?.organismo.nombre
            : hojaRuta.cargoCierre?.nombre,
        fecha: dayjs(hojaRuta.fechaCierre).format('YYYY-MM-DD'),
        motivoCierre: hojaRuta.motivoCierre,
        srcFoto: hojaRuta.usuarioCierre?.persona?.fotoPerfil
          ? UtilService.armarURLSegura(
              String(process.env.URL_BACKEND),
              `storage/foto-perfil`,
              hojaRuta.usuarioCierre?.persona?.fotoPerfil
            )
          : undefined,
        genero: hojaRuta.usuarioCierre?.persona?.genero || undefined,
      }
    }

    let citeHojaRutaPadre: string | undefined = undefined

    let idDocPrincipalHR = idDocumentoPrincipal

    if (hojaRuta.cite?.copia) {
      const derivacionInicial =
        await this.derivacionServicio.obtenerDerivacionInicial(idHojaRuta)

      if (derivacionInicial) {
        idDocPrincipalHR = derivacionInicial.idDocumentoPrincipal
      }
    }

    let datosDocumentoPrincipal: undefined | DocumentoInfo = undefined
    if (participante.tipo !== ParamTipoParticipanteHR.CARGO) {
      const documentoPrincipal =
        await this.documentoServicio.obtenerPorId(idDocPrincipalHR)

      if (!documentoPrincipal) {
        throw new PreconditionFailedException(
          'No se pudo encontrar el archivo principal de la hoja de ruta'
        )
      }

      const archivosAdjuntos: ArchivoAdjuntoDocumentoInfo[] =
        this.componentesDocumentoService.obtenerArchivosAdjuntos(
          documentoPrincipal.id,
          documentoPrincipal.plantillaDoc.datosPlantilla,
          documentoPrincipal.datos
        )

      datosDocumentoPrincipal = {
        id: documentoPrincipal.id,
        cite: documentoPrincipal.cite?.cite || MENSAJE_DOCUMENTO_SIN_CITE,
        asunto: (documentoPrincipal.resumen?.asunto as string) || 'SIN ASUNTO',
        clasificacion:
          (documentoPrincipal.resumen?.clasificacion as string) ||
          'SIN CLASIFICACIÓN',
        estado: documentoPrincipal.estado,
        accionesPermitidas: {
          // AL SER EL PRIMER DOCUMENTO DE LA HOJA DE RUTA COPIA ASIGNAMOS LOS PERMISOS
          tabla: [
            PermisosDocumentoTablaEnum.VER,
            PermisosDocumentoTablaEnum.SEGUIMIENTO,
          ],
          visor: [],
          editor: [],
        },
        archivoGenerado: documentoPrincipal.archivoGenerado
          ? {
              id: documentoPrincipal.archivoGenerado?.id,
              nombre: documentoPrincipal.archivoGenerado?.nombreFisico || '',
              nombreUUID:
                documentoPrincipal.archivoGenerado.nombreFisico.split('.')[0],
              url: `${FileService.getUrlCompleta(documentoPrincipal.archivoGenerado?.nombreFisico, 'archivo')}`,
            }
          : null,
        adjuntos: archivosAdjuntos,
        fechaCreacion: dayjs(documentoPrincipal.fechaCreacion).format(
          'YYYY-MM-DD'
        ),
        tipoPlantilla: documentoPrincipal.plantillaDoc.datosPlantilla.tipo,
        tipoDocumento: documentoPrincipal.plantillaDoc.datosPlantilla.nombre,
        documentoPrincipal: idDocumentoPrincipal === documentoPrincipal.id,
        requiereAtencion: false,
        fechaModificacion: dayjs(documentoPrincipal.fechaModificacion).format(
          'YYYY-MM-DD'
        ),
      }
    }

    if (hojaRuta.cite?.copia) {
      citeHojaRutaPadre = hojaRuta.hojaRutaPadre?.cite?.cite
    }

    const referenciasHojaRuta =
      await this.hojaRutaServicio.buscarReferenciasHojaRuta(hojaRuta.id)

    const hojasRutaAgrupadas =
      await this.hojaRutaServicio.buscarAgrupacionesHojaRuta(hojaRuta.id)

    let hojaRutaAgrupadaEn: HojaRutaAgrupadaDto | undefined = undefined
    if (hojaRuta.estado === EstadoHojaRuta.CERRADO) {
      const busquedaAgrupacion =
        await this.hojaRutaServicio.buscarHojaRutaAgrupada(hojaRuta.id)
      if (busquedaAgrupacion) {
        hojaRutaAgrupadaEn = {
          id: busquedaAgrupacion.hojaRuta.id,
          cite: busquedaAgrupacion.hojaRuta.cite?.cite,
          fechaAgrupacion: dayjs(busquedaAgrupacion.fechaCreacion).format(
            'YYYY-MM-DD'
          ),
        }
      }
    }

    let derivacionesUsuario: DerivacionesUsuarioHojaRutaDto[] = []
    if (
      hojaRuta.estado === EstadoHojaRuta.EN_PROCESO &&
      participanteHojaRuta?.estaConmigo
    ) {
      // OBTIENE LAS DERIVACIONES REALIZADAS POR EL USUARIO (COPIAS)
      derivacionesUsuario = await this.obtenerDerivacionesUsuarioHojaRuta(
        hojaRuta.id,
        participanteHojaRuta.idTipoParticipante,
        participante.tipo,
        usuarioAuditoria
      )
    }

    const etiquetas: string[] = []
    if (participanteHojaRuta) {
      const participanteConEtiquetas =
        await this.participanteHojaRutaServicio.buscarEtiquetasPorParticipante({
          idHojaRuta: hojaRuta.id,
          idParticipanteHR: participanteHojaRuta.id,
        })
      if (participanteConEtiquetas) {
        participanteConEtiquetas.etiquetaParticipanteHRList.forEach(
          (etiqPart) => {
            etiquetas.push(etiqPart.idEtiqueta)
          }
        )
      }
    }

    const datosHojaRuta: HojaRutaInfo = {
      id: hojaRuta.id,
      cite: hojaRuta.cite?.cite || MENSAJE_HOJA_RUTA_SIN_CITE,
      asunto: hojaRuta.asunto,
      estado: hojaRuta.estado as EstadoHojaRuta,
      participante: participanteHojaRuta
        ? {
            idTipo: participanteHojaRuta.idTipoParticipante,
            tipo: participanteHojaRuta.tipoParticipante,
          }
        : undefined,
      accionesPermitidas: participanteHojaRuta
        ? await this.hojaRutaServicio.obtenerPermisosHojaRutaParticipante(
            hojaRuta.id,
            participanteHojaRuta.idTipoParticipante,
            participante,
            usuarioAuditoria
          )
        : {
            tabla: [],
            visor: [],
            editor: [],
          },
      referencias:
        referenciasHojaRuta?.map((ref) => ({
          cite: ref.hojaRutaReferencia?.cite?.cite,
          id: ref.hojaRutaReferencia?.id,
        })) || undefined,
      hojasRutaAgrupadas:
        hojasRutaAgrupadas?.map((item) => ({
          id: item.idHojaRutaFinalizada,
          fechaAgrupacion: dayjs(item.fechaCreacion).format('YYYY-MM-DD'),
          cite: item.hojaRutaFinalizada?.cite?.cite,
        })) || undefined,
      citeHojaRutaPadre: citeHojaRutaPadre,
      documentoPrincipal: datosDocumentoPrincipal,
      idDocumentoPrincipal: idDocPrincipalHR,
      esCopia: !!citeHojaRutaPadre,
      derivadoPor: valorDerivadoPor,
      derivadoA: valorDerivadoA,
      cerradoPor: cerradoPor,
      hojaRutaAgrupadaEn: hojaRutaAgrupadaEn,
      ventanillaRecepcion: ventanillaRecepcion,
      derivacionesRealizadas: derivacionesUsuario,
      origenHojaRuta:
        hojaRuta.origen === OrigenHojaRuta.INTERNO
          ? 'HOJA DE RUTA INTERNA'
          : hojaRuta.origen === OrigenHojaRuta.EXTERNO_DIGITAL
            ? 'HOJA DE RUTA EXTERNA DIGITAL'
            : 'HOJA DE RUTA EXTERNA',
      datosSolicitante: participanteHojaRuta?.participeEnHojaRuta
        ? {
            nombrePersona:
              hojaRuta.datosSolicitante.solicitante ===
                ParamSolicitante.PERSONA_NATURAL ||
              hojaRuta.datosSolicitante.solicitante ===
                ParamSolicitante.USUARIO_INTERNO
                ? hojaRuta.datosSolicitante.nombrePersona
                : hojaRuta.datosSolicitante.titulo,
            titulo:
              hojaRuta.datosSolicitante.solicitante ===
                ParamSolicitante.PERSONA_NATURAL ||
              hojaRuta.datosSolicitante.solicitante ===
                ParamSolicitante.USUARIO_INTERNO
                ? hojaRuta.datosSolicitante.titulo
                : hojaRuta.datosSolicitante.nombrePersona ===
                    NOMBRE_USUARIO_SISTEMA
                  ? 'Entidad'
                  : hojaRuta.datosSolicitante.nombrePersona,
            solicitante:
              hojaRuta.datosSolicitante.solicitante ===
              ParamSolicitante.USUARIO_INTERNO
                ? 'Usuario'
                : 'Remitente',
            tipoPersona:
              hojaRuta.datosSolicitante.solicitante ===
              ParamSolicitante.ENTIDAD_PUBLICA
                ? 'Persona juridica'
                : hojaRuta.datosSolicitante.solicitante ===
                    ParamSolicitante.ENTIDAD_PRIVADA
                  ? 'Entidad privada'
                  : hojaRuta.datosSolicitante.solicitante ===
                      ParamSolicitante.PERSONA_NATURAL
                    ? 'Persona natural'
                    : 'Usuario interno',
            fechaCreacion: UtilService.formatoFecha(hojaRuta.fechaCreacion),
            genero: hojaRuta.datosSolicitante.genero,
            srcFoto: hojaRuta.datosSolicitante.fotoPerfil
              ? UtilService.armarURLSegura(
                  String(process.env.URL_BACKEND),
                  `storage/foto-perfil`,
                  hojaRuta.datosSolicitante.fotoPerfil
                )
              : undefined,
          }
        : undefined,
      etiquetas,
      sincronizarAdjuntos:
        hojaRuta.solicitudesExternasEntrada?.descargasPendientes?.length > 0 ||
        undefined,
    }

    return datosHojaRuta
  }

  async descargarAdjuntosSolicitudesExternas(
    idHojaRuta: string,
    usuarioAuditoria: string
  ) {
    const solictudExternaEntrada =
      await this.solicitudExternaEntradaServicio.buscarPorIdHojaRuta(idHojaRuta)

    if (!solictudExternaEntrada) {
      throw new PreconditionFailedException(
        'No existe la solicitud externa de entrada'
      )
    }

    const descargasPendientesNuevo: DescargasPendientesSolicitudExternaEntrada[] =
      []

    if (
      solictudExternaEntrada.descargasPendientes &&
      solictudExternaEntrada.descargasPendientes.length > 0
    ) {
      for (const descargaItem of solictudExternaEntrada.descargasPendientes) {
        const { error } = await this.nidoLondrasServicio.descargarArchivo({
          idTransaccion: solictudExternaEntrada.idTransaccion,
          hash: descargaItem.hash,
          tipo: descargaItem.tipoDescarga,
          carpetaDestino: STORAGE_NFS_PATH_ADJUNTOS,
          nombreFisico: descargaItem.nombreFisico,
        })
        if (error) {
          descargasPendientesNuevo.push({ ...descargaItem })
        }
      }
      await this.solicitudExternaEntradaServicio.actualizarSolicitudExternaEntrada(
        solictudExternaEntrada.id,
        { descargasPendientes: descargasPendientesNuevo },
        usuarioAuditoria
      )
      if (descargasPendientesNuevo.length > 0) {
        throw new BaseException(null, {
          httpStatus: HttpStatus.PRECONDITION_FAILED,
          mensaje:
            'Los archivos adjuntos enviados digitalmente no pudieron descargarse. Por favor, contacta al administrador del sistema.',
          clientInfo: {
            descargasPendientes: descargasPendientesNuevo.map(
              (item) => item.nombreFisico
            ),
          },
        })
      }
    }
  }

  async historicoDocumentosHojaRuta(
    idHojaRuta: string,
    participante: ParticipanteAuditoria,
    realizarAccionComo: RealizarAccionComo | undefined,
    usuarioAuditoria: string
  ) {
    const { idTipoParticipante } = this.obtenerParticipanteAuditoria(
      'para ver el histórico de documentos',
      participante,
      realizarAccionComo
    )

    this.logger.info('participante => ', idTipoParticipante)

    const hojaRuta = await this.hojaRutaServicio.obtenerDetallePorParticipante(
      idHojaRuta,
      {
        tipo: participante.tipo,
        ids: participante.datosParticipante.map((item) => item.idTipo),
      },
      usuarioAuditoria
    )

    if (!hojaRuta) {
      throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_FOUND)
    }

    if (!hojaRuta.cite.copia) {
      throw new PreconditionFailedException(
        'La hoja de ruta no cuenta con archivos anteriores.'
      )
    }

    const derivacionInicial =
      await this.derivacionServicio.obtenerDerivacionInicial(idHojaRuta)

    if (!derivacionInicial) {
      throw new PreconditionFailedException(Messages.DERIVACION_NOT_FOUND)
    }

    const derivacionesAnteriores =
      await this.derivacionServicio.listarDerivacionesAnterioresHojaRuta(
        derivacionInicial
      )

    const derivacionesAnterioresFiltradas = derivacionesAnteriores
      .filter(
        (derivacion, index, self) =>
          index ===
          self.findIndex((t) => t.idHojaRuta === derivacion.idHojaRuta)
      )
      .filter((item) => item.idHojaRuta !== hojaRuta.id)

    const documentosFinales: any[] = []
    for (const derivacion of derivacionesAnterioresFiltradas) {
      const documentosHojaRuta = derivacion.hojaRuta.hojaRutaDocList

      const docs = documentosHojaRuta
        .filter(
          (item) =>
            item.idDerivacion !==
              derivacionesAnterioresFiltradas[
                derivacionesAnterioresFiltradas.length - 1
              ]?.id &&
            dayjs(derivacionInicial.fechaCreacion).isAfter(
              dayjs(item.documento.fechaCreacion)
            )
        )
        .sort((docA, docB) => {
          return dayjs(docA.fechaCreacion).diff(dayjs(docB.fechaCreacion))
            ? 1
            : -1
        })
      for (const doc of docs) {
        documentosFinales.push(doc.documento)
      }
    }

    return documentosFinales
  }

  async crearHojaRutaConDocumento(
    datos: CrearHojaRutaDocumentoDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    this.logger.info('participante => ', participante)

    const { participanteSeleccionado } = this.obtenerParticipanteAuditoria(
      'para crear un documento con hoja de ruta',
      participante,
      datos.realizarAccionComo
    )

    if (participanteSeleccionado.tipo !== ParamTipoParticipanteHR.CARGO) {
      throw new PreconditionFailedException(
        'Debe tener un cargo activo para crear un documento con hoja de ruta'
      )
    }

    const op = async (transaction: EntityManager) => {
      await this.consultaUsuarioInterno.verificarCargoActivoUsuario(
        usuarioAuditoria,
        participanteSeleccionado.idTipo,
        'crear un documento',
        transaction
      )

      const plantilla =
        await this.plantillaServicio.obtenerPlantillaComponentes(
          datos.idPlantilla,
          transaction
        )

      if (!plantilla || plantilla?.estado !== EstadoPlantilla.PUBLICADO) {
        throw new PreconditionFailedException(Messages.PLANTILLA_NOT_FOUND)
      }
      const {
        idDocumento,
        archivosAdjuntosNuevos,
        archivosAdjuntosEliminar,
        imagenesHTMLEliminar,
        imagenesHTMLNuevas,
      } = await this.crearArmarDocumento(
        {
          plantilla: plantilla,
          valores: datos.valores,
          tipoCreacionDocumento: TipoCreacionDocumento.CREAR,
          config: datos.configuracion,
        },
        {
          id: null,
          origen: OrigenHojaRuta.INTERNO,
          estado: EstadoHojaRuta.NUEVO,
          cite: undefined,
        },
        participanteSeleccionado,
        usuarioAuditoria,
        transaction
      )

      const tareaPendienteHR: ItemTareasHojaRutaType = {
        idDocumento: idDocumento,
        tarea: `${TareasHojaRutaEnum.COMPLETAR_DOCUMENTO_BORRADOR}: ${plantilla.nombre}`,
        fecha: dayjs().toDate(),
      }

      const usuario =
        await this.consultaUsuarioInterno.buscarUsuarioInternoPorId(
          usuarioAuditoria,
          transaction
        )
      if (!usuario) {
        throw new PreconditionFailedException(Messages.USER_NOT_FOUND)
      }

      const datosParticipante = {
        idTipoParticipante: participanteSeleccionado.idTipo,
        idUsuario: usuarioAuditoria,
        titulo: participanteSeleccionado.nombreTipo,
        tipoParticipante: participanteSeleccionado.tipo,
        participanteInterino: participanteSeleccionado.esInterino,
      }
      const nombreParticipante = UtilService.armarNombreCompleto(
        usuario.datosPersonales
      )
      const nuevaHojaRuta = await this.hojaRutaServicio.crearHojaRuta(
        {
          asunto: datos.asunto,
          idDocumento: idDocumento,
          solicitante: ParamSolicitante.USUARIO_INTERNO,
          idOrganismo: participanteSeleccionado.organismo,
          origenHojaRuta: OrigenHojaRuta.INTERNO,
          idHojaRutaPadre: null,
          estaConParticipante: {
            idTipo: participanteSeleccionado.idTipo,
            idUsuario:
              participanteSeleccionado.tipo === ParamTipoParticipanteHR.CARGO
                ? usuarioAuditoria
                : null,
            nombrePersona: nombreParticipante,
            tipo: participanteSeleccionado.tipo,
            titulo: participanteSeleccionado.nombreTipo,
            fechaAsignacion: dayjs().toDate(),
            proveido: '-',
          },
          datosSolicitante: {
            ...datosParticipante,
            nombrePersona: nombreParticipante,
            genero: usuario.datosPersonales.genero,
            fotoPerfil: usuario.datosPersonales.fotoPerfil,
            solicitante: ParamSolicitante.USUARIO_INTERNO,
          },
          datosOrigen: {
            ...datosParticipante,
            origen: OrigenHojaRuta.INTERNO,
            nombre: nombreParticipante,
          },
          idVentanillaOrigen: null,
        },
        {
          tipo: participanteSeleccionado.tipo,
          idTipo: participanteSeleccionado.idTipo,
          idUsuario: usuarioAuditoria,
          esInterino: participanteSeleccionado.esInterino,
        },
        {
          pendientes: [tareaPendienteHR],
          ultimaTareaCompletada: null,
          documentosEnRevision: [],
        },
        usuarioAuditoria,
        transaction
      )

      const derivacionInicial =
        await this.derivacionServicio.crearDerivacionInicial(
          {
            proveido: '-',
            tiempoEstimadoAtencion: null,
            idHojaRuta: nuevaHojaRuta.id,
            idDocumentoPrincipal: idDocumento,
            tipoParticipante: participanteSeleccionado.tipo,
            idTipoParticipante: participanteSeleccionado.idTipo,
            participanteInterino: participanteSeleccionado.esInterino,
          },
          usuarioAuditoria,
          transaction
        )

      await this.hojaRutaServicio.asociarDocumento(
        {
          idHojaRuta: nuevaHojaRuta.id,
          idDocumento: idDocumento,
          idDerivacion: derivacionInicial.id,
        },
        usuarioAuditoria,
        transaction
      )

      await this.componentesDocumentoService.procesarArchivosAdjuntos(
        archivosAdjuntosNuevos,
        archivosAdjuntosEliminar
      )

      await this.componentesDocumentoService.procesarImagenesHTML(
        imagenesHTMLNuevas,
        imagenesHTMLEliminar
      )

      return {
        hojaRuta: nuevaHojaRuta.id,
        documento: idDocumento,
      }
    }

    return transaction
      ? await op(transaction)
      : await this.hojaRutaServicio.runTransaction(op)
  }

  async crearDocumentoAsociadoAUnaHojaRuta(
    datos: CrearAsociarDocumentoHrDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const plantilla = await this.plantillaServicio.obtenerPlantillaComponentes(
      datos.idPlantilla,
      transaction
    )

    if (!plantilla || plantilla?.estado !== EstadoPlantilla.PUBLICADO) {
      throw new PreconditionFailedException(Messages.PLANTILLA_NOT_FOUND)
    }

    const { participanteSeleccionado } = this.obtenerParticipanteAuditoria(
      'para crear un documento asociado a una hoja de ruta',
      participante,
      datos.realizarAccionComo
    )

    if (participanteSeleccionado.tipo !== ParamTipoParticipanteHR.CARGO) {
      throw new PreconditionFailedException(
        'Debe tener un cargo activo para crear un documento asociado a una hoja de ruta'
      )
    }

    const op = async (transaction: EntityManager) => {
      await this.consultaUsuarioInterno.verificarCargoActivoUsuario(
        usuarioAuditoria,
        participanteSeleccionado.idTipo,
        'crear un documento',
        transaction
      )

      const hojaRuta = await this.hojaRutaServicio.buscarHojaRutaPorId(
        datos.idHojaRuta,
        transaction
      )

      if (hojaRuta?.estado === EstadoHojaRuta.NUEVO) {
        throw new PreconditionFailedException(
          'No se puede agregar un documento a una hoja de ruta que no tiene CITE.'
        )
      }

      if (
        !hojaRuta ||
        (hojaRuta.estado !== EstadoHojaRuta.EN_PROCESO &&
          hojaRuta.estado !== EstadoHojaRuta.CREADO)
      ) {
        throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_FOUND)
      }

      // creamos al participante que tiene la hoja de ruta para que apruebe la asociación
      const participanteConHojaRuta =
        await this.participanteHojaRutaServicio.buscarParticipanteQueTieneHojaRuta(
          hojaRuta.id,
          transaction
        )

      if (!participanteConHojaRuta) {
        throw new PreconditionFailedException(Messages.PARTICIPANTE_NOT_FOUND)
      }

      if (
        participanteConHojaRuta.tipoParticipante !==
          ParamTipoParticipanteHR.CARGO ||
        !participanteConHojaRuta.idUsuario
      ) {
        throw new PreconditionFailedException(
          'El usuario que tiene la hoja de ruta no cuenta con un cargo activo por lo que no se puede proseguir.'
        )
      }

      const hojaDeRutaEstaConOtroCargoPeroMismoUsuario =
        participanteConHojaRuta.idTipoParticipante !==
          participanteSeleccionado.idTipo &&
        participanteConHojaRuta.idUsuario === usuarioAuditoria &&
        participanteConHojaRuta.tipoParticipante ===
          participanteSeleccionado.tipo

      const cargoInactivo = participante.datosParticipante.find(
        (item) => item.idTipo === participanteConHojaRuta.idTipoParticipante
      )

      if (hojaDeRutaEstaConOtroCargoPeroMismoUsuario && !cargoInactivo) {
        throw new PreconditionFailedException(
          `El cargo "${participanteConHojaRuta.participanteTipoCargo?.nombre}" con el que se tenia que atender la hoja de ruta ${hojaRuta.cite.cite} no se encuentra activo, se debe transferir la hoja de ruta para proseguir.`
        )
      }

      // VERIFICAMOS QUE EL USUARIO AL QUE SE SOLICITARA LA ASOCIACIÓN TENGA UN CARGO ACTIVO
      await this.consultaUsuarioInterno.verificarCargoActivoUsuario(
        participanteConHojaRuta.idUsuario,
        participanteConHojaRuta.idTipoParticipante,
        'solicitar la asociación del documento, la hoja de ruta a la que se quiere asociar debe estar con un usuario con cargo "ACTIVO"',
        transaction
      )

      let estadoAsociacionDocumento: EstadoHojaRutaDocumento =
        EstadoHojaRutaDocumento.PENDIENTE

      const hojaRutaEstaConUsuarioAuditoria =
        participanteConHojaRuta.idTipoParticipante ===
          participanteSeleccionado.idTipo &&
        participanteConHojaRuta.tipoParticipante ===
          participanteSeleccionado.tipo &&
        participanteConHojaRuta.idUsuario === usuarioAuditoria

      let idDerivacion: string | null = null
      if (hojaRutaEstaConUsuarioAuditoria) {
        estadoAsociacionDocumento = EstadoHojaRutaDocumento.ACTIVO
        const ultimaDerivacion =
          await this.derivacionServicio.obtenerUltimaDerivacion(
            hojaRuta.id,
            transaction
          )
        ultimaDerivacion && (idDerivacion = ultimaDerivacion.id)
      }

      const {
        idDocumento,
        archivosAdjuntosNuevos,
        archivosAdjuntosEliminar,
        imagenesHTMLEliminar,
        imagenesHTMLNuevas,
      } = await this.crearArmarDocumento(
        {
          valores: datos.valores,
          plantilla,
          tipoCreacionDocumento: TipoCreacionDocumento.ASOCIACION,
        },
        {
          id: hojaRuta.id,
          origen: hojaRuta.origen,
          estado: hojaRuta.estado,
          cite: hojaRuta.cite?.cite,
        },
        participanteSeleccionado,
        usuarioAuditoria,
        transaction
      )

      await this.hojaRutaServicio.asociarDocumento(
        {
          idHojaRuta: datos.idHojaRuta,
          idDocumento: idDocumento,
          idDerivacion: idDerivacion,
          estado: estadoAsociacionDocumento,
        },
        usuarioAuditoria,
        transaction
      )

      if (
        hojaRutaEstaConUsuarioAuditoria &&
        participanteConHojaRuta?.derivacionAutomaticaConfigurada
      ) {
        throw new PreconditionFailedException(
          'No se puede asociar un documento a una hoja de ruta que tiene derivación automática configurada.'
        )
      }

      // CREAMOS PARTICIPANTE_HR PARA VISUALIZAR EL DOCUMENTO
      await this.participanteHojaRutaServicio.actualizarCrearBandejaParticipanteHRDocumento(
        {
          bandeja: ParamBandeja.HOJAS_RUTA_PENDIENTES,
          estaConmigo: hojaRutaEstaConUsuarioAuditoria,
          tareasHR: {
            documentosEnRevision: [],
            pendientes: [
              {
                idDocumento: idDocumento,
                tarea: `${TareasHojaRutaEnum.COMPLETAR_DOCUMENTO_BORRADOR}: ${plantilla.nombre}`,
                fecha: dayjs().toDate(),
              },
            ],
            ultimaTareaCompletada: null,
          },
          participeEnHR: hojaRutaEstaConUsuarioAuditoria,
          estadoParticipanteHR: EstadoParticipanteHojaRuta.ACTIVO,
          documentosEnLosQueParticipe: [idDocumento],
          derivacionAutomaticaConfigurada: false,
        },
        {
          idHojaRuta: datos.idHojaRuta,
          idUsuario: usuarioAuditoria,
          idTipoParticipante: participanteSeleccionado.idTipo,
          tipoParticipante: participanteSeleccionado.tipo,
          participanteInterino: participanteSeleccionado.esInterino,
        },
        usuarioAuditoria,
        transaction
      )

      if (!hojaRutaEstaConUsuarioAuditoria) {
        const datosParticipanteDocumento: CrearParticipanteDocDto = {
          tipoParticipacion: ParamTipoParticipacionDoc.PARA_ASOCIACION,
          ordenParticipacion: 1,
          idUsuario: participanteConHojaRuta.idUsuario,
          idCargo: participanteConHojaRuta.idTipoParticipante,
          participanteInterino: participanteConHojaRuta.participanteInterino,
          idDocumento: idDocumento,
          bandeja: ParamBandeja.DOCUMENTOS_PENDIENTES,
        }

        await this.documentoServicio.crearActualizarParticipanteAsociacionDoc(
          datosParticipanteDocumento,
          usuarioAuditoria,
          transaction
        )
      }

      await this.componentesDocumentoService.procesarArchivosAdjuntos(
        archivosAdjuntosNuevos,
        archivosAdjuntosEliminar
      )

      await this.componentesDocumentoService.procesarImagenesHTML(
        imagenesHTMLNuevas,
        imagenesHTMLEliminar
      )

      return {
        hojaRuta: datos.idHojaRuta,
        documento: idDocumento,
      }
    }
    return transaction
      ? await op(transaction)
      : await this.hojaRutaServicio.runTransaction(op)
  }

  async eliminarHojaRuta(
    idHojaRuta: string,
    datos: TipoParticipanteDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const { idTipoParticipante } = this.obtenerParticipanteAuditoria(
      'para eliminar la hoja de ruta',
      participante,
      datos.realizarAccionComo
    )

    const hojaRutaEncontrada =
      await this.hojaRutaServicio.buscarHojasRutaPorIdConEtiquetas(idHojaRuta)

    if (!hojaRutaEncontrada) {
      throw new NotFoundException('No se pudo encontrar la hojas de ruta')
    }

    const op = async (transaction: EntityManager) => {
      await this.consultaUsuarioInterno.verificarCargoActivoUsuario(
        usuarioAuditoria,
        idTipoParticipante,
        'eliminar la hoja de ruta',
        transaction
      )

      const hojaRuta =
        await this.hojaRutaServicio.obtenerDetallePorParticipante(
          idHojaRuta,
          {
            tipo: participante.tipo,
            ids: [idTipoParticipante],
          },
          usuarioAuditoria,
          transaction
        )

      if (!hojaRuta) {
        throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_FOUND)
      }

      if (hojaRuta.estado === EstadoHojaRuta.NUEVO && !hojaRuta.idCite) {
        await this.hojaRutaServicio.eliminarHojaRuta(
          idHojaRuta,
          participante,
          datos.realizarAccionComo,
          usuarioAuditoria,
          transaction
        )
      } else {
        throw new PreconditionFailedException(
          'No se puede eliminar la hoja de ruta porque ya ha sido enviada'
        )
      }

      for (const participanteHR of hojaRutaEncontrada.participantes) {
        for (const etiquetaPart of participanteHR.etiquetaParticipanteHRList) {
          await this.removerEtiqueta(
            {
              idEtiqueta: etiquetaPart.idEtiqueta,
              idHojaRuta: hojaRutaEncontrada.id,
            },
            participante,
            usuarioAuditoria,
            transaction
          )
        }
      }

      return hojaRuta.id
    }

    return transaction
      ? await op(transaction)
      : await this.hojaRutaServicio.runTransaction(op)
  }

  async agruparHojaRuta(
    datos: AgruparHojaRutaDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const { idTipoParticipante } = this.obtenerParticipanteAuditoria(
      'para agrupar hojas de ruta',
      participante,
      datos.realizarAccionComo
    )

    if (datos.hojaRutaAgruparList.length === 0) {
      throw new PreconditionFailedException(
        'No se ha seleccionado ninguna hoja de ruta para agrupar.'
      )
    }

    const op = async (transaction: EntityManager) => {
      await this.consultaUsuarioInterno.verificarCargoActivoUsuario(
        usuarioAuditoria,
        idTipoParticipante,
        'agrupar hojas de ruta',
        transaction
      )

      const hojaRutaPrincipal =
        await this.hojaRutaServicio.obtenerDetallePorParticipante(
          datos.hojaRutaPrincipal,
          {
            tipo: participante.tipo,
            ids: [idTipoParticipante],
          },
          usuarioAuditoria,
          transaction
        )

      if (!hojaRutaPrincipal) {
        throw new PreconditionFailedException(
          'La hoja de ruta marcada como principal no existe o no contiene un estado valido.'
        )
      }

      if (
        hojaRutaPrincipal.estado !== EstadoHojaRuta.EN_PROCESO &&
        hojaRutaPrincipal.estado !== EstadoHojaRuta.CREADO
      ) {
        throw new PreconditionFailedException(
          'La hoja de ruta principal no se encuentra en estado EN PROCESO'
        )
      }

      // LA AGRUPACIÓN SOLO LA REALIZA UN USUARIO CON ROL FUNCIONARIO
      if (
        !hojaRutaPrincipal.participantes.find(
          (part) =>
            part.estaConmigo &&
            part.idUsuario === usuarioAuditoria &&
            part.idTipoParticipante === idTipoParticipante &&
            part.tipoParticipante === participante.tipo
        )
      ) {
        throw new PreconditionFailedException(
          `La hoja de ruta con cite ${hojaRutaPrincipal.cite?.cite} no se encuentra en tu bandeja, por lo que no puedes agruparla.`
        )
      }

      const ultimaDerivacion =
        await this.derivacionServicio.obtenerUltimaDerivacion(
          hojaRutaPrincipal.id,
          transaction
        )

      if (!ultimaDerivacion) {
        throw new PreconditionFailedException(
          'No se pueden agrupar las hojas de ruta debido a que nos encontró la última derivación de la hoja de ruta principal.'
        )
      }

      const hojasRutaAgrupar: string[] = []
      for (const hojaRutaId of datos.hojaRutaAgruparList) {
        if (hojaRutaId === hojaRutaPrincipal.id) continue

        const hojaRuta =
          await this.hojaRutaServicio.obtenerDetallePorParticipante(
            hojaRutaId,
            {
              tipo: participante.tipo,
              ids: [idTipoParticipante],
            },
            usuarioAuditoria,
            transaction
          )

        if (!hojaRuta) {
          throw new PreconditionFailedException(
            'La hoja de ruta a agrupar no existe o no contiene un estado valido.'
          )
        }

        if (hojaRuta.estado !== EstadoHojaRuta.EN_PROCESO) {
          throw new PreconditionFailedException(
            `La hoja de ruta con cite ${hojaRuta.cite?.cite || MENSAJE_HOJA_RUTA_SIN_CITE} a agrupar no se encuentra en estado EN PROCESO.`
          )
        }

        const participanteConHojaRuta = hojaRuta.participantes.find((part) => {
          return (
            part.idUsuario === usuarioAuditoria &&
            part.idTipoParticipante === idTipoParticipante &&
            part.tipoParticipante &&
            participante.tipo &&
            part.estaConmigo
          )
        })

        if (!participanteConHojaRuta) {
          throw new PreconditionFailedException(
            `La hoja de ruta con cite ${hojaRuta.cite?.cite} no se encuentra en tu bandeja, por lo que no puedes agruparla.`
          )
        }

        hojasRutaAgrupar.push(hojaRuta.id)
      }

      await this.hojaRutaServicio.agruparHojaRuta(
        hojaRutaPrincipal.id,
        hojasRutaAgrupar,
        ultimaDerivacion.id,
        datos.realizarAccionComo,
        participante,
        usuarioAuditoria,
        transaction
      )

      for (const idHojaRuta of hojasRutaAgrupar) {
        // ACTUALIZAMOS LA DERIVACIÓN DEL PARTICIPANTE PARA EL SEGUIMIENTO
        const ultimaDerivacion =
          await this.derivacionServicio.obtenerUltimaDerivacion(
            idHojaRuta,
            transaction
          )

        if (
          !ultimaDerivacion ||
          ultimaDerivacion?.idTipoParticipante !== idTipoParticipante
        ) {
          throw new PreconditionFailedException(
            'No se puede cerrar la hoja de ruta debido a que no se encontró al participante en la hoja de ruta.'
          )
        }

        await this.derivacionServicio.actualizarDerivacion(
          ultimaDerivacion.id,
          {
            estado: EstadoDerivacion.COMPLETADO,
            fechaAtencion: dayjs().toDate(),
            idUsuarioAtencion: usuarioAuditoria,
          },
          usuarioAuditoria,
          transaction
        )
      }

      return hojaRutaPrincipal.id
    }

    return transaction
      ? await op(transaction)
      : await this.hojaRutaServicio.runTransaction(op)
  }

  async cerrarHojaRuta(
    datos: CerrarHojaRutaDto,
    idHojaRuta: string,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const { idTipoParticipante } = this.obtenerParticipanteAuditoria(
      'para cerrar la hoja de ruta',
      participante,
      datos.realizarAccionComo
    )

    const op = async (transaction: EntityManager) => {
      await this.consultaUsuarioInterno.verificarCargoActivoUsuario(
        usuarioAuditoria,
        idTipoParticipante,
        'cerrar la hoja de ruta',
        transaction
      )

      await this.hojaRutaServicio.cerrarHojaRuta(
        idHojaRuta,
        datos.justificacion,
        datos.realizarAccionComo,
        participante,
        usuarioAuditoria,
        transaction
      )

      // ACTUALIZAMOS LA DERIVACIÓN DEL PARTICIPANTE PARA EL SEGUIMIENTO
      const ultimaDerivacion =
        await this.derivacionServicio.obtenerUltimaDerivacion(
          idHojaRuta,
          transaction
        )

      if (
        !ultimaDerivacion ||
        ultimaDerivacion?.idTipoParticipante !== idTipoParticipante
      ) {
        throw new PreconditionFailedException(
          'No se puede cerrar la hoja de ruta debido a que no se encontró al participante en la hoja de ruta.'
        )
      }

      await this.derivacionServicio.actualizarDerivacion(
        ultimaDerivacion.id,
        {
          estado: EstadoDerivacion.COMPLETADO,
          fechaAtencion: dayjs().toDate(),
          idUsuarioAtencion: usuarioAuditoria,
        },
        usuarioAuditoria,
        transaction
      )

      return idHojaRuta
    }

    return transaction
      ? await op(transaction)
      : await this.hojaRutaServicio.runTransaction(op)
  }

  async reabrirHojaRuta(
    idHojaRuta: string,
    datos: ReabrirHojaRutaDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const mensajeError = 'reabrir la hoja de ruta'

    const { idTipoParticipante } = this.obtenerParticipanteAuditoria(
      `para ${mensajeError}`,
      participante,
      datos.realizarAccionComo
    )

    const op = async (transaction: EntityManager) => {
      await this.consultaUsuarioInterno.verificarCargoActivoUsuario(
        usuarioAuditoria,
        idTipoParticipante,
        mensajeError,
        transaction
      )

      const ultimaDerivacion =
        await this.derivacionServicio.obtenerDerivacionUsuarioHojaRuta(
          idHojaRuta,
          idTipoParticipante,
          participante.tipo,
          EstadoDerivacion.COMPLETADO,
          transaction
        )

      if (!ultimaDerivacion) {
        throw new PreconditionFailedException(
          'No se puede reabrir la hoja de ruta debido a que no se encontró la última derivación del usuario.'
        )
      }

      await this.derivacionServicio.actualizarDerivacion(
        ultimaDerivacion.id,
        {
          estado: EstadoDerivacion.PENDIENTE,
          fechaAtencion: null,
          idUsuarioAtencion: usuarioAuditoria,
        },
        usuarioAuditoria,
        transaction
      )

      return await this.hojaRutaServicio.reabrirHojaRuta(
        idHojaRuta,
        datos,
        participante,
        usuarioAuditoria,
        transaction
      )
    }

    return transaction
      ? await op(transaction)
      : await this.hojaRutaServicio.runTransaction(op)
  }

  async desarchivarHojaRuta(
    datos: DesarchivarHojaRutaDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const idsCargos = await this.usuarioCargoServicio.obtenerTodosCargosUsuario(
      usuarioAuditoria,
      participante.tipo,
      datos.realizarAccionComo
    )

    const op = async (transaction: EntityManager) => {
      const idsSinRepetir = [...new Set(datos.idsHojaRuta)]

      for (const idHojaRuta of idsSinRepetir) {
        const participanteHojaRuta =
          await this.participanteHojaRutaServicio.obtenerHojaRutaPorParticipante(
            idHojaRuta,
            {
              tipo: participante.tipo,
              ids: idsCargos,
              idUsuario: usuarioAuditoria,
            },
            transaction
          )

        if (!participanteHojaRuta) {
          throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_FOUND)
        }

        if (participanteHojaRuta.bandeja !== ParamBandeja.HOJAS_RUTA_ARCHIVADAS)
          continue

        return await this.participanteHojaRutaServicio.actualizarParticipanteHojaRuta(
          participanteHojaRuta.id,
          {
            bandeja: ParamBandeja.HOJAS_RUTA_ATENDIDAS,
          },
          usuarioAuditoria,
          transaction
        )
      }
    }

    return transaction
      ? await op(transaction)
      : await this.hojaRutaServicio.runTransaction(op)
  }

  async archivarHojaRuta(
    datos: DatosArchivarHojaRutaDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    if (!datos.realizarAccionComo)
      throw new PreconditionFailedException(
        'No se ha especificado el cargo para realizar la acción.'
      )

    const idsCargos = await this.usuarioCargoServicio.obtenerTodosCargosUsuario(
      usuarioAuditoria,
      participante.tipo,
      datos.realizarAccionComo
    )

    const op = async (transaction: EntityManager) => {
      const idsSinRepetir = [...new Set(datos.idsHojaRuta)]

      for (const idHojaRuta of idsSinRepetir) {
        const participanteHojaRuta =
          await this.participanteHojaRutaServicio.obtenerHojaRutaPorParticipante(
            idHojaRuta,
            {
              tipo: participante.tipo,
              ids: idsCargos,
              idUsuario: usuarioAuditoria,
            },
            transaction
          )

        if (!participanteHojaRuta) {
          throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_FOUND)
        }

        const hojaRuta = participanteHojaRuta.hojaRuta

        if (hojaRuta.estado !== EstadoHojaRuta.CERRADO) {
          throw new PreconditionFailedException(
            `La hoja de ruta ${hojaRuta.cite ? 'con cite ' + hojaRuta.cite.cite : MENSAJE_HOJA_RUTA_SIN_CITE} no se puede archivar debido a que no contiene un estado válido.`
          )
        }

        if (
          participanteHojaRuta.bandeja !== ParamBandeja.HOJAS_RUTA_ATENDIDAS
        ) {
          throw new PreconditionFailedException(
            `La hoja de ruta con cite ${participanteHojaRuta.hojaRuta.cite?.cite} no se puede archivar debido a que no se encuentra en la bandeja de hojas de ruta atendidas.`
          )
        }

        await this.participanteHojaRutaServicio.actualizarParticipanteHojaRuta(
          participanteHojaRuta.id,
          {
            bandeja: ParamBandeja.HOJAS_RUTA_ARCHIVADAS,
          },
          usuarioAuditoria,
          transaction
        )
      }
    }

    return transaction
      ? await op(transaction)
      : await this.hojaRutaServicio.runTransaction(op)
  }

  async verificarCierreHojaRuta(idHojaRuta: string) {
    const hojaRuta = await this.hojaRutaServicio.buscarHojaRutaPorId(idHojaRuta)

    if (!hojaRuta) {
      throw new NotFoundException(Messages.HOJA_RUTA_NOT_FOUND)
    }

    const derivacionInicial =
      await this.derivacionServicio.obtenerDerivacionInicial(idHojaRuta)

    if (!derivacionInicial) {
      throw new NotFoundException(Messages.DERIVACION_NOT_FOUND)
    }

    const derivacionesHijas =
      await this.derivacionServicio.listarDerivacionesPorHojaRuta(
        derivacionInicial,
        {}
      )

    const hojasRutaCopias = derivacionesHijas.filter(
      (derivacion) =>
        derivacion.idHojaRuta !== idHojaRuta &&
        derivacion.hojaRuta.estado === EstadoHojaRuta.EN_PROCESO
    )

    if (hojasRutaCopias.length > 0) {
      return {
        advertencia:
          'La hoja de ruta tiene copias activas, al cerrar la hoja de ruta estas continuaran su flujo. ¿Desea continuar?',
        mostrarAdvertencia: true,
      }
    }

    const derivacionesPadres =
      await this.derivacionServicio.listarDerivacionesAnterioresHojaRuta(
        derivacionInicial
      )

    const hojasRutaPadres = derivacionesPadres.filter(
      (derivacion) =>
        derivacion.idHojaRuta !== idHojaRuta &&
        derivacion.hojaRuta.estado === EstadoHojaRuta.EN_PROCESO
    )

    if (hojasRutaPadres.length > 0) {
      return {
        advertencia:
          'Esta copia de hoja de ruta aún cuenta con su hoja de ruta padre activa, al cerrar la hoja de ruta su origen continuara su flujo. ¿Desea continuar?',
        mostrarAdvertencia: true,
      }
    }

    return {
      advertencia: null,
      mostrarAdvertencia: false,
    }
  }

  async buscarHojaRutaPorCite(cite: string) {
    const hojaRuta = await this.hojaRutaServicio.buscarHojaRutaPorCite(cite)

    if (
      hojaRuta &&
      (hojaRuta.estado === EstadoHojaRuta.EN_PROCESO ||
        hojaRuta?.estado === EstadoHojaRuta.CREADO)
    ) {
      return {
        id: hojaRuta.id,
        cite: hojaRuta.cite.cite,
        asunto: hojaRuta.asunto,
        participanteConHojaRuta: {
          nombrePersona:
            hojaRuta.estaCon.tipo === ParamTipoParticipanteHR.CARGO
              ? hojaRuta.estaCon.nombrePersona
              : hojaRuta.estaCon.tipo,
          nombreParticipante: hojaRuta.estaCon.titulo,
        },
      }
    } else {
      return null
    }
  }

  private async obtenerDerivacionesUsuarioHojaRuta(
    idHojaRuta: string,
    idTipoParticipante: string,
    tipoParticipante: ParamTipoParticipanteHR,
    usuarioAuditoria: string
  ) {
    const ultimaDerivacion =
      await this.derivacionServicio.obtenerDerivacionUsuarioHojaRuta(
        idHojaRuta,
        idTipoParticipante,
        tipoParticipante,
        EstadoDerivacion.PENDIENTE
      )

    if (!ultimaDerivacion) {
      throw new PreconditionFailedException(Messages.DERIVACION_NOT_FOUND)
    }

    if (
      (ultimaDerivacion.usuarioAtencion !== null ||
        ultimaDerivacion.usuarioAtencion !== usuarioAuditoria) &&
      ultimaDerivacion.tipoParticipante !== tipoParticipante &&
      ultimaDerivacion.idTipoParticipante !== idTipoParticipante
    ) {
      return []
    }

    const derivacionesUsuarioHojaRuta: DerivacionesUsuarioHojaRutaDto[] = []

    const derivacionesHojaRuta =
      await this.derivacionServicio.listarDerivacionesPorHojaRuta(
        ultimaDerivacion,
        {}
      )

    // OBTENEMOS TODAS LAS DERIVACIONES QUE TENGAN COMO PADRE A LA HOJA DE RUTA
    const derivacionesHojaRutaPadre = derivacionesHojaRuta.filter(
      (derivacion) => {
        return derivacion.rutaPadre?.id === ultimaDerivacion.id
      }
    )

    for (const derivacion of derivacionesHojaRuta) {
      const esDerivacionHojaRutaPrincipal = derivacionesHojaRutaPadre.some(
        (item) => item.id === derivacion.rutaPadre?.id
      )

      if (!esDerivacionHojaRutaPrincipal) {
        continue
      }
      const fechaAtencion = derivacion?.tiempoEstimadoAtencion
        ? dayjs(derivacion?.tiempoEstimadoAtencion).toDate()
        : null
      const tiempoAtencion = UtilService.obtenerTiempoDeAtencion(fechaAtencion)

      const { valorNombreParticipante, nombreUsuarioAtencion } =
        this.hojaRutaServicio.obtenerNombreParticipanteDerivacion(
          derivacion.tipoParticipante,
          derivacion
        )

      derivacionesUsuarioHojaRuta.push({
        id: derivacion.id,
        cite: derivacion.hojaRuta.cite?.cite,
        derivadoA: {
          prioridad: undefined,
          proveido: derivacion.proveido,
          tiempoAtencion: tiempoAtencion,
          nombrePersona: derivacion.usuarioAtencion
            ? UtilService.armarNombreCompleto(
                derivacion.usuarioAtencion.persona
              )
            : nombreUsuarioAtencion,
          tipoParticipante: derivacion.tipoParticipante,
          nombreParticipante: valorNombreParticipante,
          fechaDerivacion: dayjs(derivacion?.fechaCreacion).format(
            'YYYY-MM-DD HH:mm'
          ),
        },
      })
    }

    return derivacionesUsuarioHojaRuta
  }

  async modificarAsuntoHojaRuta(
    idHojaRuta: string,
    datos: ActualizarAsuntoHojaRutaDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const { participanteSeleccionado } = this.obtenerParticipanteAuditoria(
      'para modificar el asunto de la hoja de ruta',
      participante,
      datos.realizarAccionComo
    )

    const op = async (transaction: EntityManager) => {
      const hojaRutaParticipante =
        await this.participanteHojaRutaServicio.buscarParticipanteHojaRuta(
          idHojaRuta,
          {
            idTipo: participanteSeleccionado.idTipo,
            tipo: participanteSeleccionado.tipo,
            idUsuario: usuarioAuditoria,
          },
          transaction
        )

      if (!hojaRutaParticipante) {
        throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_FOUND)
      }

      // VERIFICAMOS QUE LA HOJA DE RUTA ESTE CON EL PARTICIPANTE Y QUE SEA EL USUARIO QUE CREO LA HOJA DE RUTA
      const participanteTieneHojaRuta = hojaRutaParticipante.estaConmigo
      if (!participanteTieneHojaRuta) {
        throw new PreconditionFailedException(
          'No se puede modificar el asunto de la hoja de ruta debido a que no se encuentra en tu bandeja.'
        )
      }

      const participanteEsPropietarioHR =
        hojaRutaParticipante.hojaRuta.idUsuarioOrigen === usuarioAuditoria &&
        (hojaRutaParticipante.hojaRuta.idUsuarioOrigen === null ||
          (participanteSeleccionado.tipo === ParamTipoParticipanteHR.CARGO &&
            hojaRutaParticipante.hojaRuta.idCargoOrigen ===
              participanteSeleccionado.idTipo))

      if (!participanteEsPropietarioHR) {
        throw new PreconditionFailedException(
          'No se puede modificar el asunto de la hoja de ruta debido a que no eres el propietario de la hoja de ruta.'
        )
      }

      await this.hojaRutaServicio.actualizarHojaRuta(
        idHojaRuta,
        {
          asunto: datos.asunto,
        },
        usuarioAuditoria,
        transaction
      )

      return idHojaRuta
    }
    return transaction
      ? await op(transaction)
      : await this.hojaRutaServicio.runTransaction(op)
  }

  async transferirHojaRutaTitular(
    datos: TransferirTitularHrDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    if (datos.realizarAccionComo !== RealizarAccionComo.INTERINO) {
      throw new PreconditionFailedException(
        'No se ha especificado el cargo para realizar la acción.'
      )
    }

    const idsCargos = await this.usuarioCargoServicio.obtenerTodosCargosUsuario(
      usuarioAuditoria,
      participante.tipo,
      datos.realizarAccionComo
    )

    const op = async (transaction: EntityManager) => {
      const { hojaRuta, participanteActual } =
        await this.obtenerHojaRutaParaTransferir(
          {
            idsCargos: idsCargos,
            idHojaRuta: datos.idHojaRuta,
          },
          participante,
          usuarioAuditoria,
          transaction
        )

      // VERIFICAMOS QUE SU CARGO HAYA FINALIZADO PARA PODER TRANSFERIR
      const cargosUsuario =
        await this.consultaUsuarioInterno.listarAsignacionesUsuarioPorTipo(
          usuarioAuditoria,
          participante.tipo,
          transaction
        )

      // BUSCAMOS EL CARGO INTERINO Y QUE ESTE FINALIZADO
      const cargoFinalizado = cargosUsuario.find(
        (cargo) =>
          idsCargos.includes(cargo.idCargo) &&
          cargo.tipoAsignacion === ParamTipoAsignacionCargo.INTERINO &&
          cargo.estado === UsuarioCargoEstado.FINALIZADO
      )

      if (!cargoFinalizado) {
        throw new PreconditionFailedException(
          'No se puede transferir la hoja de ruta debido a que tu cargo no se encuentra finalizado.'
        )
      }

      // BUSCAMOS AL USUARIO TITULAR ACTIVO PARA PODER TRANSFERIR LA HOJA DE RUTA
      const usuarioTitular =
        await this.consultaUsuarioInterno.obtenerUsuarioCargoTitular(
          participanteActual.idTipoParticipante,
          [UsuarioCargoEstado.ACTIVO],
          transaction
        )

      if (!usuarioTitular) {
        throw new PreconditionFailedException(
          `No se puede transferir la hoja de ruta debido a que no se encontró al usuario titular activo del cargo ${cargoFinalizado.cargo.nombre}.`
        )
      }

      await this.transferirHojaRutaInterinoTitular(
        hojaRuta,
        {
          hrEstaConMigo: participanteActual.estaConmigo,
          idUsuario: usuarioTitular.idUsuario,
          tipoParticipante: participante.tipo,
          nombreCompletoUsuario: UtilService.armarNombreCompleto(
            usuarioTitular.usuario.persona
          ),
          nombreCargo: usuarioTitular.cargo.nombre,
          idCargo: participanteActual.idTipoParticipante,
          esCargoInterino:
            usuarioTitular.tipoAsignacion === ParamTipoAsignacionCargo.INTERINO,
        },
        usuarioAuditoria,
        transaction
      )

      const mensaje: Messages =
        `La hoja de ruta con cite ${hojaRuta.cite ? hojaRuta.cite.cite : MENSAJE_HOJA_RUTA_SIN_CITE} ha sido transferida al usuario ${UtilService.armarNombreCompleto(usuarioTitular.usuario.persona)}.` as Messages

      return { resultado: hojaRuta.id, mensaje }
    }

    return transaction
      ? await op(transaction)
      : await this.hojaRutaServicio.runTransaction(op)
  }

  async transferirHojaRutaAlInterino(
    datos: {
      idHojaRuta: string
      realizarAccionComo: RealizarAccionComo
    },
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const { participanteSeleccionado } = this.obtenerParticipanteAuditoria(
      'para modificar el asunto de la hoja de ruta',
      participante,
      datos.realizarAccionComo
    )

    const op = async (transaction: EntityManager) => {
      const { hojaRuta, participanteActual } =
        await this.obtenerHojaRutaParaTransferir(
          {
            idHojaRuta: datos.idHojaRuta,
            idsCargos: [participanteSeleccionado.idTipo],
          },
          participante,
          usuarioAuditoria,
          transaction
        )

      // BUSCAMOS AL USUARIO INTERINO ACTIVO PARA PODER TRANSFERIR LA HOJA DE RUTA
      const usuarioInterino =
        await this.consultaUsuarioInterno.obtenerUsuarioCargoInterino(
          participanteSeleccionado.idTipo, // idCargo titular
          [UsuarioCargoEstado.ACTIVO, UsuarioCargoEstado.PENDIENTE], // estado del cargo INTERINO
          transaction
        )

      if (!usuarioInterino) {
        throw new PreconditionFailedException(
          `No se puede transferir la hoja de ruta debido a que no se encontró al usuario interino activo del cargo.`
        )
      }

      await this.transferirHojaRutaInterinoTitular(
        hojaRuta,
        {
          hrEstaConMigo: participanteActual.estaConmigo,
          idUsuario: usuarioInterino.idUsuario,
          tipoParticipante: participante.tipo,
          nombreCompletoUsuario: UtilService.armarNombreCompleto(
            usuarioInterino.usuario.persona
          ),
          nombreCargo: usuarioInterino.cargo.nombre,
          idCargo: usuarioInterino.cargo.id,
          esCargoInterino:
            usuarioInterino.tipoAsignacion ===
            ParamTipoAsignacionCargo.INTERINO,
        },
        usuarioAuditoria,
        transaction
      )

      const mensaje: Messages =
        `La hoja de ruta con cite ${hojaRuta.cite ? hojaRuta.cite.cite : MENSAJE_HOJA_RUTA_SIN_CITE} ha sido transferida al usuario ${UtilService.armarNombreCompleto(usuarioInterino.usuario.persona)}.` as Messages

      return { resultado: hojaRuta.id, mensaje }
    }

    return transaction
      ? await op(transaction)
      : await this.hojaRutaServicio.runTransaction(op)
  }

  private async obtenerHojaRutaParaTransferir(
    datos: {
      idHojaRuta: string
      idsCargos: string[] // idsCargo usuario
    },
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const hojaRuta = await this.hojaRutaServicio.obtenerDetallePorParticipante(
      datos.idHojaRuta,
      {
        tipo: participante.tipo,
        ids: datos.idsCargos,
      },
      usuarioAuditoria,
      transaction
    )

    if (!hojaRuta) {
      throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_FOUND)
    }

    const participanteActual = hojaRuta.participantes.find(
      (part) =>
        part.idUsuario === usuarioAuditoria &&
        datos.idsCargos.includes(part.idTipoParticipante) &&
        part.tipoParticipante === participante.tipo
    )

    if (
      !participanteActual ||
      participanteActual?.bandeja !== ParamBandeja.HOJAS_RUTA_PENDIENTES ||
      !participanteActual?.estaConmigo
    ) {
      throw new PreconditionFailedException(
        'No se puede transferir la hoja de ruta debido a que no se encuentra en tu bandeja.'
      )
    }
    return { hojaRuta, participanteActual }
  }

  private async transferirHojaRutaInterinoTitular(
    hojaRuta: HojaRuta,
    destinatario: {
      hrEstaConMigo: boolean
      idUsuario: string
      tipoParticipante: ParamTipoParticipanteHR
      nombreCompletoUsuario: string
      nombreCargo: string
      idCargo: string
      esCargoInterino: boolean
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const pendientesHojaRuta = hojaRuta.hojaRutaDocList.filter((item) =>
      ESTADO_DOCUMENTOS_PENDIENTES_HOJA_RUTA_TRANSFERENCIA.includes(
        item.documento.estado as EstadoDocumento
      )
    )

    if (pendientesHojaRuta.length > 0) {
      for (const pendiente of pendientesHojaRuta) {
        await this.transferenciaServicio.finalizarProcesoRevisionDocumento(
          pendiente.documento.id,
          destinatario.esCargoInterino
            ? ProveidosFijos.DOCUMENTO_ENVIO_CANCELADO_POR_USUARIO_TITULAR
            : ProveidosFijos.DOCUMENTO_ENVIO_CANCELADO_POR_USUARIO_INTERINO,
          usuarioAuditoria,
          transaction
        )
      }
    }

    // TRANSFERIR LA HOJA DE RUTA AL TITULAR O INTERINO
    if (destinatario.hrEstaConMigo) {
      await this.derivacionServicio.transferirHojaRuta(
        hojaRuta.id,
        usuarioAuditoria,
        {
          idUsuario: destinatario.idUsuario,
          tipo: destinatario.tipoParticipante,
          nombreUsuario: destinatario.nombreCompletoUsuario,
          nombreTipo: destinatario.nombreCargo,
          esCargoInterino: destinatario.esCargoInterino,
          idTipo: destinatario.idCargo,
        },
        true,
        usuarioAuditoria,
        transaction
      )
    }
  }

  private async crearArmarDocumento(
    datos: {
      valores: Record<string, string | number | boolean | object>
      plantilla: DatosPlantillaDocumentoDto
      tipoCreacionDocumento: TipoCreacionDocumento
      config?: ConfigDocJSON | null
    },
    hojaRuta: {
      id: string | null
      cite: string | undefined
      estado: EstadoHojaRuta
      origen: OrigenHojaRuta
    },
    participanteSeleccionado: DatosParticipanteType,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const {
      resumen,
      valores,
      valorAsunto,
      valorTitulo,
      archivosAdjuntosEliminar,
      archivosAdjuntosNuevos,
      imagenesHTMLEliminar,
      imagenesHTMLNuevas,
    } = await this.componentesDocumentoService.armarDatosDocumento(
      datos.valores,
      undefined,
      null,
      datos.plantilla,
      {
        id: hojaRuta.id,
        origen: hojaRuta.origen,
        estado: hojaRuta.estado,
        compCite: hojaRuta.cite
          ? {
              hojaRuta: hojaRuta.cite || VALOR_CITE_HOJA_RUTA,
            }
          : undefined,
      },
      false,
      datos.tipoCreacionDocumento,
      {
        idUsuarioPropietario: usuarioAuditoria,
        idTipo: participanteSeleccionado.idTipo,
        tipoParticipate: participanteSeleccionado.tipo,
        nombreTipo: participanteSeleccionado.nombreTipo,
      },
      usuarioAuditoria,
      transaction,
      true // validacion del cite de documento al crear
    )

    const asuntoDocumento =
      valorAsunto && valorAsunto.trim().length > 0 ? valorAsunto : valorTitulo

    const { nuevoDocumento } = await this.documentoServicio.crearDocumento(
      {
        idOrganismo: participanteSeleccionado.organismo || null,
        valores: valores,
        resumen: resumen,
        datosPlantilla: datos.plantilla,
        config: datos.config,
      },
      participanteSeleccionado.tipo === ParamTipoParticipanteHR.CARGO
        ? {
            id: participanteSeleccionado.idTipo,
            esInterino: Boolean(participanteSeleccionado.esInterino),
          }
        : null,
      usuarioAuditoria,
      transaction
    )

    return {
      idDocumento: nuevoDocumento.id,
      asunto: asuntoDocumento,
      archivosAdjuntosEliminar,
      archivosAdjuntosNuevos,
      imagenesHTMLEliminar,
      imagenesHTMLNuevas,
    }
  }

  async agregarEtiqueta(
    datos: AsignarEtiquetaDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string
  ) {
    let idsParticipante: string[] = []

    if (participante.tipo === ParamTipoParticipanteHR.CARGO) {
      idsParticipante =
        await this.usuarioCargoServicio.obtenerTodosCargosUsuario(
          usuarioAuditoria,
          participante.tipo,
          datos.realizarAccionComo
        )
    } else {
      const { idTipoParticipante } = this.obtenerParticipanteAuditoria(
        'para agregar una etiqueta a un hoja de ruta',
        participante,
        datos.realizarAccionComo
      )
      idsParticipante = [idTipoParticipante]
    }

    const hojaRuta = await this.hojaRutaServicio.obtenerDetallePorParticipante(
      datos.idHojaRuta,
      {
        tipo: participante.tipo,
        ids: idsParticipante,
      },
      usuarioAuditoria
    )

    if (!hojaRuta) {
      throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_FOUND)
    }

    const participanteHojaRuta = hojaRuta.participantes.find(
      (part) =>
        idsParticipante.includes(part.idTipoParticipante) &&
        part.tipoParticipante === participante.tipo &&
        (part.idUsuario
          ? part.idUsuario === usuarioAuditoria
          : part.tipoParticipante !== ParamTipoParticipanteHR.CARGO)
    )

    if (!participanteHojaRuta) {
      throw new PreconditionFailedException(
        'El usuario no tiene permisos para etiquetar esta hoja de ruta'
      )
    }

    return await this.etiquetasServicio.etiquetar(
      {
        idEtiqueta: datos.idEtiqueta,
        idParticipanteHR: participanteHojaRuta.id,
      },
      usuarioAuditoria
    )
  }

  async removerEtiqueta(
    datos: AsignarEtiquetaDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    let idsParticipante: string[] = []

    if (participante.tipo === ParamTipoParticipanteHR.CARGO) {
      idsParticipante =
        await this.usuarioCargoServicio.obtenerTodosCargosUsuario(
          usuarioAuditoria,
          participante.tipo,
          datos.realizarAccionComo
        )
    } else {
      const { idTipoParticipante } = this.obtenerParticipanteAuditoria(
        'para remover el etiquetado la hoja de ruta',
        participante,
        datos.realizarAccionComo
      )
      idsParticipante = [idTipoParticipante]
    }

    const hojaRuta = await this.hojaRutaServicio.obtenerDetallePorParticipante(
      datos.idHojaRuta,
      {
        tipo: participante.tipo,
        ids: idsParticipante,
      },
      usuarioAuditoria
    )

    if (!hojaRuta) {
      throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_FOUND)
    }

    const participanteHojaRuta = hojaRuta.participantes.find(
      (part) =>
        idsParticipante.includes(part.idTipoParticipante) &&
        part.tipoParticipante === participante.tipo &&
        (part.idUsuario
          ? part.idUsuario === usuarioAuditoria
          : part.tipoParticipante !== ParamTipoParticipanteHR.CARGO)
    )

    if (!participanteHojaRuta) {
      throw new PreconditionFailedException(
        'El usuario no tiene permisos para remover el etiquetado de esta hoja de ruta'
      )
    }

    return await this.etiquetasServicio.removerEtiquetado(
      {
        idEtiqueta: datos.idEtiqueta,
        idParticipanteHR: participanteHojaRuta.id,
      },
      usuarioAuditoria,
      transaction
    )
  }
}
