import { BaseService } from '../../../../common/base'
import { Injectable, PreconditionFailedException } from '@nestjs/common'
import {
  DatosParticipanteType,
  ListaCantidadType,
  ParticipanteAuditoria,
} from '../../../../common/dto/abstract-controller.dto'
import { EntityManager } from 'typeorm'
import {
  ComponentesDocumentoService,
  DocumentoService,
} from '../../documentos/service'
import {
  EstadoDocumento,
  TipoCreacionDocumento,
} from '../../documentos/constant'
import { Messages } from '../../../../common/constants/response-messages'
import {
  ParamClasificacion,
  ParamSolicitante,
  ParamTipoParticipacionDoc,
  ParamTipoParticipanteHR,
  ParamValidezLegal,
} from '../../../../common/constants/parametro.enum'
import { EstadoRevision } from '../../revisiones-doc/contant'
import {
  HojaRutaService,
  ParticipanteHojaRutaService,
} from '../../hojas-ruta/service'
import {
  ActualizarDatosDocumentoDto,
  DocumentoDatosPlantilla,
  DocumentoInfo,
  FiltroDatosPlantillaDto,
  FiltroDocumentosHojaRutaDto,
  FiltroTablaDocumentosAccesosDto,
  FiltroTablaDocumentosRepositorioDto,
  FiltroDocumentosPendientesAprobacionDto,
  OpcionesConsultaTablaAprobarFirmarType,
  TipoParticipanteDto,
} from '../dto'
import {
  EstadoHojaRuta,
  EstadoHojaRutaDocumento,
  OrigenHojaRuta,
  RealizarAccionComo,
} from '../../hojas-ruta/constant'
import dayjs from 'dayjs'
import { PlantillaService } from '../../../admin/plantillas/service'
import { EtiquetaComponente } from '../../../componentes'
import {
  MENSAJE_DOCUMENTO_SIN_CITE,
  MENSAJE_HOJA_RUTA_SIN_CITE,
  STORAGE_NFS_PATH_ADJUNTOS,
  STORAGE_NFS_PATH_DOCUMENTOS,
  STORAGE_NFS_PATH_IMAGE_HTML,
  STORAGE_NFS_PATH_TEMPORAL,
} from '../../../../common/constants'
import { EstadoPlantilla } from '../../../admin/plantillas/constant'
import { UtilService } from '../../../../common/lib/util.service'
import { ArchivoAdjuntoDocumentoInfo } from '../dto/detalle-documento.dto'
import { HojaRutaDetalleDocumento } from '../dto/respuesta-doc-datos-plantilla.dto'
import {
  AccionesParaTablaEnum,
  PermisosDocumentoTablaEnum,
  PermisosEditorDocumento,
} from '../types'
import { DocumentoSimpleInfoDto } from '../dto/detalle-documento-simple.dto'
import { FlujoDocumentoService } from './flujo-documento.service'
import { FileService } from '../../../../common/lib/file.service'
import { DatoDocumento, Documento } from '../../documentos/entity'
import { PermisosDocumentoService } from './permisos-documento.service'
import {
  EstadosDocumentosEditar,
  MensajeParticipacionDocumento,
  TodasParticipacionesType,
} from '../constant'
import { DerivacionService } from '../../derivaciones/service'
import { ConsultaUsuarioInternoService } from '../../../admin/usuarios-internos/service'
import { AprobacionFirmaService } from '../../aprobaciones-firmas/service'
import { ArchivoAprobacionInfo } from '../../aprobaciones-firmas/dto/detalle-archivo-aprobacion.dto'
import path from 'path'
import {
  DatosPlantillaDocumentoDto,
  FiltroMisDocumentosDto,
  ValorComponentesDto,
} from '../../documentos/dto'
import { ParticipanteHojaRutaJSON } from '../../hojas-ruta/types'
import { GuardarEnviarDocumentoDto } from '../dto/enviar-documento.dto'
import {
  BandejaHojaRutaService,
  VerificaAccesoHojaRutaService,
} from '../../bandeja-hojas-ruta/service'
import { CrearAsociarDocumentoHrDto } from '../../bandeja-hojas-ruta/dto/crear-asociar-documento-hr.dto'
import { CrearHojaRutaDocumentoDto } from '../../bandeja-hojas-ruta/dto'
import { PermisoDocumentosService } from '../../../admin/permisos-documentos/service'
import {
  VALOR_CITE_DOCUMENTO,
  VALOR_CITE_HOJA_RUTA,
  VALOR_CODIGO,
  VALOR_FECHA,
} from '../../../componentes/cite/types'
import { IdRolEnum } from '../../../../core/authorization/rol.enum'
import { CompartirHojaRutaService } from '../../../compartidos/service'
import { VerificaAccesoDocumentoService } from './verifica-acceso-documento.service'
import { UsuarioCargoService } from '../../../admin/cargos/service'
import { SolicitudesExternasSalidaEstado } from '../../documentos/entity/solicitudes-externas-salida.entity'
import { v4 as uuid } from 'uuid'
import { sha256 } from '../../../storage/utils/subir-archivo.utils'
import { EntidadService } from '../../../admin/entidades/service'
import { ValorListaContactoType } from '../../../componentes/lista-contactos/types'
import { NidoLondrasService } from '../../../../core/external-services/nido-londras/nido-londras.service'
import { JwtService } from '@nestjs/jwt'
import dotenv from 'dotenv'

dotenv.config()

@Injectable()
export class BandejaDocumentoService extends BaseService {
  constructor(
    private documentoServicio: DocumentoService,
    private componentesDocumentoServicio: ComponentesDocumentoService,
    private hojaRutaServicio: HojaRutaService,
    private plantillaServicio: PlantillaService,
    private flujoDocumentoServicio: FlujoDocumentoService,
    private componentesDocumentoService: ComponentesDocumentoService,
    private permisosDocumentoServicio: PermisosDocumentoService,
    private derivacionServicio: DerivacionService,
    private consultaUsuarioInterno: ConsultaUsuarioInternoService,
    private aprobacionFirmaServicio: AprobacionFirmaService,
    private participanteHojaRutaServicio: ParticipanteHojaRutaService,
    private bandejaHojaRutaServicio: BandejaHojaRutaService,
    private permisoDocumentoServicio: PermisoDocumentosService,
    private compartirHojaRutaServicio: CompartirHojaRutaService,
    private verificaAccesoDocumentoServicio: VerificaAccesoDocumentoService,
    private usuarioCargoServicio: UsuarioCargoService,
    private entidadServicio: EntidadService,
    private nidoLondraServicio: NidoLondrasService,
    private verificaAccesoHojaRutaServicio: VerificaAccesoHojaRutaService,
    private jwtServicio: JwtService
  ) {
    super()
  }

  /**
   * Se obtienen todas las plantillas con las que un usuario con ROL FUNCIONARIO puede acceder
   */
  async listarPlantillasActivas() {
    return await this.plantillaServicio.listarPlantillasParaFuncionario()
  }

  async listarDocumentosRepositorio(
    filtro: FiltroTablaDocumentosRepositorioDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string
  ) {
    const { participanteSeleccionado } = this.obtenerParticipanteAuditoria(
      'para acceder a la bandeja de repositorio',
      participante,
      filtro.realizarAccionComo
    )

    const idsCargos = await this.usuarioCargoServicio.obtenerTodosCargosUsuario(
      usuarioAuditoria,
      participanteSeleccionado.tipo,
      filtro.realizarAccionComo
    )

    const organismosPermitidos: string[] = []
    if (participanteSeleccionado.tipo === ParamTipoParticipanteHR.CARGO) {
      const { organismosPermiso } =
        await this.verificaAccesoDocumentoServicio.obtenerOrganismosVisualizacionDocumentos(
          usuarioAuditoria,
          participanteSeleccionado.idTipo
        )
      organismosPermitidos.push(...organismosPermiso)
    }

    const puedeVerDocumentosSecreto = Boolean(participanteSeleccionado.esMAE)

    const participanteActivo = participante.datosParticipante.find(
      (part) => part.tipoAsignacionCargo === filtro.realizarAccionComo
    )

    const clasificacionDocumentosVisibles = [ParamClasificacion.PUBLICO]

    if (participanteActivo) {
      clasificacionDocumentosVisibles.push(
        ParamClasificacion.RESERVADO,
        ParamClasificacion.CONFIDENCIAL
      )
    }

    if (puedeVerDocumentosSecreto) {
      clasificacionDocumentosVisibles.push(ParamClasificacion.SECRETO)
    }

    const documentos = await this.documentoServicio.listarDocumentosRepositorio(
      filtro,
      { ocultarDocumentosEnLosQueParticipe: true },
      idsCargos,
      {
        idsOrganismos: organismosPermitidos,
        idOrganismoUsuario: participanteSeleccionado.organismo || '0',
        clasificacionPermitida: clasificacionDocumentosVisibles,
      },
      usuarioAuditoria
    )

    const listaDocumentos = await this.armarListaDocumentosRepositorio(
      documentos[0],
      AccionesParaTablaEnum.REPOSITORIO,
      participanteSeleccionado,
      usuarioAuditoria
    )

    const respuesta: [DocumentoSimpleInfoDto[], number] = [
      listaDocumentos,
      documentos[1],
    ]

    return respuesta
  }

  async listarDocumentosAccesoPermisos(
    filtro: FiltroTablaDocumentosAccesosDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string
  ) {
    const { participanteSeleccionado } = this.obtenerParticipanteAuditoria(
      'para listar los documentos autorizados',
      participante,
      filtro.realizarAccionComo
    )

    const permisos =
      await this.permisoDocumentoServicio.listarPermisosParaFiltros(
        usuarioAuditoria,
        participanteSeleccionado.organismo || '0'
      )

    const documentos = await this.documentoServicio.listarDocumentosPermitidos(
      filtro,
      permisos
    )

    const listaDocumentos = await this.armarListaDocumentosRepositorio(
      documentos[0] || [],
      AccionesParaTablaEnum.ACCESOS,
      participanteSeleccionado,
      usuarioAuditoria,
      true
    )

    const respuesta: [DocumentoSimpleInfoDto[], number] = [
      listaDocumentos,
      documentos[1],
    ]

    return respuesta
  }

  private async obtenerDocumentosCompartidosPorHojaRuta(
    idHojaRuta: string,
    paginacionQueryDto: FiltroDocumentosHojaRutaDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string
  ): Promise<ListaCantidadType<DocumentoInfo>> {
    const participanteAuditoriaElegido =
      this.obtenerParticipanteAuditoriaSinError(
        'para ver el documento',
        participante,
        paginacionQueryDto.realizarAccionComo
      )

    const documentos =
      await this.documentoServicio.obtenerDocumentosCompartidosPorHojaRuta(
        idHojaRuta,
        paginacionQueryDto
      )

    const documentosFiltrados: DocumentoInfo[] =
      await this.datosDocumentosCompartidosHojaRuta(
        documentos[0],
        participanteAuditoriaElegido?.participanteSeleccionado || null,
        usuarioAuditoria
      )

    const respuesta: ListaCantidadType<DocumentoInfo> = [
      documentosFiltrados,
      documentos[1],
    ]
    return respuesta
  }

  async obtenerDocumentosPorHojasRuta(
    paginacionQueryDto: FiltroDocumentosHojaRutaDto,
    idHojaRuta: string,
    participante: ParticipanteAuditoria,
    rolAuditoria: string,
    usuarioAuditoria: string
  ): Promise<ListaCantidadType<DocumentoInfo>> {
    await this.verificaAccesoHojaRutaServicio.verificaAccesoPorIdHojaRuta(
      idHojaRuta,
      {
        mensajeError:
          'No tiene permisos suficientes para ver los documentos de esta Hoja de ruta',
      },
      usuarioAuditoria,
      participante,
      paginacionQueryDto.realizarAccionComo
    )
    const idsCargos = await this.usuarioCargoServicio.obtenerTodosCargosUsuario(
      usuarioAuditoria,
      participante.tipo,
      paginacionQueryDto.realizarAccionComo
    )

    const participanteEsGestorSalida =
      participante.tipo === ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA &&
      rolAuditoria === IdRolEnum.GESTOR_SALIDA

    if (
      idsCargos.length === 0 &&
      ![IdRolEnum.FUNCIONARIO, IdRolEnum.GESTOR_SALIDA].includes(
        rolAuditoria as IdRolEnum
      )
    ) {
      return [[], 0] as ListaCantidadType<DocumentoInfo>
    }

    // EN CASO DE SER CARGO, DEVUELVE TODOS LOS IDS CARGOS QUE TUVO O TIENE el usuarioAuditoria
    let idsTipoParticipante: string[] = []

    if (participante.tipo === ParamTipoParticipanteHR.CARGO) {
      idsTipoParticipante =
        await this.usuarioCargoServicio.obtenerTodosCargosUsuario(
          usuarioAuditoria,
          participante.tipo,
          paginacionQueryDto.realizarAccionComo
        )
    } else {
      const { participanteSeleccionado } = this.obtenerParticipanteAuditoria(
        'para obtener el detalle de la hoja de ruta',
        participante,
        paginacionQueryDto.realizarAccionComo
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
        return await this.obtenerDocumentosCompartidosPorHojaRuta(
          idHojaRuta,
          paginacionQueryDto,
          participante,
          usuarioAuditoria
        )
      }
      throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_BANDEJA)
    }

    const participanteAuditoria =
      participante.tipo === ParamTipoParticipanteHR.CARGO
        ? hojaRuta.participantes.find(
            (part) =>
              idsCargos.includes(part.idTipoParticipante) &&
              part.idUsuario === usuarioAuditoria
          )
        : participanteEsGestorSalida
          ? hojaRuta.participantes.find(
              (part) =>
                idsTipoParticipante.includes(part.idTipoParticipante) &&
                (part.idUsuario === null || part.idUsuario === usuarioAuditoria)
            )
          : null

    if (hojaRuta.cite?.copia && participanteAuditoria?.participeEnHojaRuta) {
      // OBTENEMOS EL PRIMER DOCUMENTO QUE PERTENECE A LA HOJA DE RUTA PADRE
      paginacionQueryDto.hojaRutaEsCopia = true
      const derivacionInicial =
        await this.derivacionServicio.obtenerDerivacionInicial(idHojaRuta)
      if (derivacionInicial?.idDocumentoPrincipal) {
        paginacionQueryDto.idDocumentoPrincipalHR =
          derivacionInicial.idDocumentoPrincipal
      }
    }

    // DOCUMENTO PRINCIPAL POR DERIVACIÓN PARTICIPANTE
    const derivacionAnteriorParticipante =
      await this.derivacionServicio.obtenerPenultimaDerivacion(idHojaRuta)

    const idDocumentoPrincipalHR =
      derivacionAnteriorParticipante?.idDocumentoPrincipal || null

    const participeEnHojaRuta = !participanteEsGestorSalida
      ? hojaRuta.participantes.find(
          (part) =>
            idsCargos.includes(part.idTipoParticipante) &&
            part.tipoParticipante === ParamTipoParticipanteHR.CARGO
        )
      : hojaRuta.participantes.find(
          (part) =>
            idsTipoParticipante.includes(part.idTipoParticipante) &&
            (part.idUsuario === null || part.idUsuario === usuarioAuditoria)
        )

    if (participeEnHojaRuta) {
      paginacionQueryDto.tieneHojaRuta = participeEnHojaRuta.estaConmigo
      paginacionQueryDto.participaEnHojaRuta =
        participeEnHojaRuta.participeEnHojaRuta
    }

    const [rows, count] =
      await this.documentoServicio.obtenerDocumentosPorHojaRuta(
        idHojaRuta,
        paginacionQueryDto,
        usuarioAuditoria
      )

    const participanteAuditoriaElegido =
      this.obtenerParticipanteAuditoriaSinError(
        'para obtener el detalle de la hoja de ruta',
        participante,
        paginacionQueryDto.realizarAccionComo
      )

    const documentosFiltrados: DocumentoInfo[] =
      await this.datosDocumentosHojaRuta(
        rows,
        {
          hojaRutaEstaConmigo: participeEnHojaRuta?.estaConmigo || false,
          participeEnHojaRuta:
            participeEnHojaRuta?.participeEnHojaRuta || false,
        },
        idDocumentoPrincipalHR || '0',
        {
          tipo: participante.tipo,
          idTipoList: idsTipoParticipante,
          tieneParticipacionActiva: !!participanteAuditoriaElegido,
          participacionActivaEsMAE: Boolean(
            participanteAuditoriaElegido?.participanteSeleccionado.esMAE
          ),
        },
        usuarioAuditoria,
        rolAuditoria
      )

    const respuesta: ListaCantidadType<DocumentoInfo> = [
      documentosFiltrados,
      count,
    ]

    return respuesta
  }

  async obtenerMisDocumentos(
    filtros: FiltroMisDocumentosDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string
  ) {
    const participanteAuditoriaElegido =
      this.obtenerParticipanteAuditoriaSinError(
        'para ver el documento',
        participante,
        filtros.realizarAccionComo
      )

    const idsCargos = await this.usuarioCargoServicio.obtenerTodosCargosUsuario(
      usuarioAuditoria,
      participante.tipo,
      filtros.realizarAccionComo
    )

    if (idsCargos.length === 0) {
      return [[], 0] as ListaCantidadType<DocumentoSimpleInfoDto>
    }

    const documentos = await this.documentoServicio.listarMisDocumentos(
      filtros,
      idsCargos,
      usuarioAuditoria
    )

    const listaDocumentos: DocumentoSimpleInfoDto[] = []
    for (const partDoc of documentos[0]) {
      const documento = partDoc.documento

      const plantillaDocumento = documento.plantillaDoc.datosPlantilla

      const participacionDocumento = documento.participantes
        ?.sort((a, b) => Number(a.id) - Number(b.id))
        .find((participante) => participante.idUsuario === usuarioAuditoria)

      listaDocumentos.push({
        id: documento.id,
        cite: documento.resumen?.compCite?.cite || MENSAJE_DOCUMENTO_SIN_CITE,
        asunto: documento.resumen.asunto || '',
        clasificacion: documento.resumen.clasificacion || '',
        estado: documento.estado as EstadoDocumento,
        fechaCreacion: dayjs(documento.fechaCreacion).format('YYYY-MM-DD'),
        tipo: plantillaDocumento?.nombre,
        fechaModificacion: dayjs(documento.fechaModificacion).format(
          'YYYY-MM-DD'
        ),
        cantidadUsuariosCompartidos: documento.cantidadUsuariosCompartidos,
        archivoGenerado: documento.archivoGenerado
          ? {
              id: documento.archivoGenerado?.id,
              nombre: documento.archivoGenerado?.nombreFisico || '',
              url: `${process.env.URL_BACKEND}documentos/archivo/${documento.archivoGenerado?.nombreFisico}`,
            }
          : null,
        hojaRuta: {
          id: documento.hojaRutaDoc?.idHojaRuta,
          asunto: documento.hojaRutaDoc?.hojaRuta?.asunto,
          cite:
            documento.resumen.compCite?.hojaRuta || MENSAJE_HOJA_RUTA_SIN_CITE,
          esCopia: documento.hojaRutaDoc?.hojaRuta?.cite?.copia || false,
          citeHojaRutaPadre:
            documento.hojaRutaDoc.hojaRuta?.hojaRutaPadre?.cite?.cite ||
            undefined,
        },
        tipoParticipacion: participacionDocumento
          ? MensajeParticipacionDocumento[
              participacionDocumento.tipoParticipacion
            ]
          : MensajeParticipacionDocumento.NINGUNA,
        validezLegal:
          documento.plantillaDoc?.datosPlantilla?.validezLegal ||
          ParamValidezLegal.CIUDADANIA_DIGITAL,
        accionesPermitidas:
          await this.permisosDocumentoServicio.obtenerAccionesDocumento(
            documento,
            {
              tipo: participante.tipo,
              idTipoList: idsCargos,
              tieneParticipacionActiva: !!participanteAuditoriaElegido,
              participacionActivaEsMAE: Boolean(
                participanteAuditoriaElegido?.participanteSeleccionado.esMAE
              ),
            },
            usuarioAuditoria,
            null,
            AccionesParaTablaEnum.MIS_DOCUMENTOS,
            undefined,
            'tabla'
          ),
      })
    }

    const respuesta: ListaCantidadType<DocumentoSimpleInfoDto> = [
      listaDocumentos,
      documentos[1],
    ]

    return respuesta
  }

  // #region DUPLICAR DOCUMENTO
  async verificarDuplicarDocumento(
    idDocumento: string,
    usuarioAuditoria: string,
    participante: ParticipanteAuditoria,
    realizarAccionComo?: RealizarAccionComo
  ) {
    const documento =
      await this.verificaAccesoDocumentoServicio.verificaAccesoPorIdDocumento(
        idDocumento,
        {
          mensajeError:
            'No tiene permisos suficientes para ver el documento que desea duplicar',
        },
        usuarioAuditoria,
        participante,
        realizarAccionComo
      )

    if (!documento || documento.idUsuarioPropietario !== usuarioAuditoria) {
      throw new PreconditionFailedException(Messages.DOCUMENTO_NOT_FOUND)
    }

    const plantilla = await this.plantillaServicio.obtenerPlantillaPorId(
      documento.plantillaDoc.datosPlantilla.id
    )

    if (!plantilla || plantilla?.estado !== EstadoPlantilla.PUBLICADO) {
      throw new PreconditionFailedException(
        'La plantilla del documento que intenta duplicar no existe o no se encuentra activa.'
      )
    }

    if (
      documento.plantillaDoc.hashDatosPlantilla !== plantilla.hashDatosPlantilla
    ) {
      throw new PreconditionFailedException(
        'No se puede duplicar el documento debido a que la plantilla ha sido modificada.'
      )
    }

    return { documento }
  }

  private async duplicarDatosDocumento(
    documento: Documento,
    idHojaRuta: string | undefined
  ): Promise<DocumentoDatosPlantilla> {
    let citeHojaRuta: string | undefined = undefined
    let idHojaRutaAsociar: string | undefined = undefined
    let asuntoHojaRuta: string | undefined = undefined

    if (idHojaRuta) {
      const hojaRuta =
        await this.hojaRutaServicio.buscarHojaRutaPorId(idHojaRuta)
      if (!hojaRuta) {
        throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_FOUND)
      }
      citeHojaRuta = hojaRuta?.cite?.cite
      idHojaRutaAsociar = idHojaRuta
      asuntoHojaRuta = hojaRuta?.asunto
    }

    const datosPlantilla = documento.plantillaDoc.datosPlantilla

    const componenteCite = datosPlantilla.componentes.find(
      (item) => item.componente.etiqueta === EtiquetaComponente.cite
    )

    const componenteArchivosAdjuntos = datosPlantilla.componentes.find(
      (item) => item.componente.etiqueta === EtiquetaComponente.archivoAdjunto
    )

    // COMPONENTES QUE TIENEN EL CONTENIDO HTML
    const componenteHTML = datosPlantilla.componentes.filter(
      (item) => item.componente.etiqueta === EtiquetaComponente.contenidoHTML
    )
    const textoHTML = datosPlantilla.componentes.filter(
      (item) => item.componente.etiqueta === EtiquetaComponente.textoHTML
    )

    // Usamos un reduce asíncrono para manejar las promesas
    const valores = await documento.datos.reduce(
      async (accPromise, dato) => {
        const acc = await accPromise
        if (
          componenteCite &&
          dato.clave ===
            `${componenteCite.componente.etiqueta}_${componenteCite.posicion}`
        ) {
          acc[
            `${componenteCite.componente.etiqueta}_${componenteCite.posicion}`
          ] = {
            cite: VALOR_CITE_DOCUMENTO,
            codigo: VALOR_CODIGO,
            fecha: VALOR_FECHA,
            hojaRuta: citeHojaRuta || VALOR_CITE_HOJA_RUTA,
          }
          return acc
        }

        if (
          componenteArchivosAdjuntos &&
          dato.clave ===
            `${componenteArchivosAdjuntos.componente.etiqueta}_${componenteArchivosAdjuntos.posicion}`
        ) {
          acc[
            `${componenteArchivosAdjuntos.componente.etiqueta}_${componenteArchivosAdjuntos.posicion}`
          ] = {
            archivos: [],
          }
          return acc
        }

        if (
          componenteHTML &&
          componenteHTML.length > 0 &&
          componenteHTML.find(
            (comp) =>
              `${comp.componente.etiqueta}_${comp.posicion}` === dato.clave
          )
        ) {
          acc[dato.clave] = await this.procesarImagenesDocumentoDuplicar(
            String(dato.valor.valor)
          )
          return acc
        }

        if (
          textoHTML &&
          textoHTML.length > 0 &&
          textoHTML.find(
            (comp) =>
              `${comp.componente.etiqueta}_${comp.posicion}` === dato.clave
          )
        ) {
          acc[dato.clave] = await this.procesarImagenesDocumentoDuplicar(
            String(dato.valor.valor)
          )
          return acc
        }

        acc[dato.clave] = dato.valor.valor
        return acc
      },
      Promise.resolve({} as Record<string, any>)
    )

    const respuesta: DocumentoDatosPlantilla = {
      id: '0',
      estado: EstadoDocumento.BORRADOR,
      resumen: '',
      cite: MENSAJE_DOCUMENTO_SIN_CITE,
      hojaRuta: {
        id: idHojaRutaAsociar || '0',
        estado: EstadoHojaRuta.CREADO,
        asunto: asuntoHojaRuta || '',
        cite: citeHojaRuta || MENSAJE_HOJA_RUTA_SIN_CITE,
      },
      valores: valores,
      tienePermiso: true,
      accionesPermitidas: {
        tabla: [
          PermisosDocumentoTablaEnum.EDITAR,
          PermisosDocumentoTablaEnum.VER,
        ],
        visor: [],
        editor: [
          PermisosEditorDocumento.ENVIAR,
          PermisosEditorDocumento.GUARDAR,
        ],
      },
      plantilla: {
        id: datosPlantilla.id,
        nombre: datosPlantilla.nombre,
        tipo: datosPlantilla.tipo,
        sigla: datosPlantilla.sigla,
        validezLegal: datosPlantilla.validezLegal,
        multiplesPara: datosPlantilla.multiplesPara,
        componentes: datosPlantilla.componentes.reduce((nuevoValor, dato) => {
          if (
            idHojaRuta &&
            dato.componente.etiqueta === EtiquetaComponente.derivacionAutomatica
          ) {
            return nuevoValor
          }
          nuevoValor[`${dato.componente.etiqueta}_${dato.posicion}`] = {
            etiqueta: dato.componente.etiqueta,
            posicion: dato.posicion,
            config: dato.config,
          }
          return nuevoValor
        }, {}),
        configPagina: datosPlantilla.configPagina,
      },
    }

    return respuesta
  }
  // #endregion

  async listarDocumentosPendientesFirma(
    filtro: FiltroDocumentosPendientesAprobacionDto,
    validezLegal: ParamValidezLegal,
    participante: ParticipanteAuditoria,
    rolAuditoria: string,
    usuarioAuditoria: string
  ) {
    if (
      !(
        rolAuditoria === IdRolEnum.FUNCIONARIO ||
        rolAuditoria === IdRolEnum.VENTANILLA
      )
    ) {
      throw new PreconditionFailedException('Rol inválido')
    }

    let participanteAuditoriaSeleccionado: DatosParticipanteType | null = null

    const opcionesConsulta: OpcionesConsultaTablaAprobarFirmarType = {
      esVentanilla: participante.tipo === ParamTipoParticipanteHR.VENTANILLA,
      validezLegal,
      tipoParticipantesDoc: [
        ParamTipoParticipacionDoc.PARA,
        ParamTipoParticipacionDoc.VIA,
        ParamTipoParticipacionDoc.DE,
      ],
    }

    if (rolAuditoria === IdRolEnum.FUNCIONARIO) {
      const idsCargos =
        await this.usuarioCargoServicio.obtenerTodosCargosUsuario(
          usuarioAuditoria,
          participante.tipo,
          filtro.realizarAccionComo
        )
      opcionesConsulta.idsCargos = idsCargos
      if (idsCargos.length === 0) {
        return [[], 0] as ListaCantidadType<DocumentoSimpleInfoDto>
      }

      const participanteAuditoriaElegido =
        this.obtenerParticipanteAuditoriaSinError(
          `para ver la lista de documentos`,
          participante,
          filtro.realizarAccionComo
        )

      participanteAuditoriaSeleccionado =
        participanteAuditoriaElegido?.participanteSeleccionado || null
    } else {
      const { participanteSeleccionado } = this.obtenerParticipanteAuditoria(
        `para ver documentos pendientes de ${validezLegal === ParamValidezLegal.CIUDADANIA_DIGITAL ? 'aprobación' : 'firma'}`,
        participante,
        filtro.realizarAccionComo
      )
      participanteAuditoriaSeleccionado = participanteSeleccionado
    }

    const documentos =
      await this.documentoServicio.listarDocumentosPendientesFirma(
        filtro,
        opcionesConsulta,
        rolAuditoria,
        usuarioAuditoria
      )

    const listaDocumentos = await this.armarListaDocumentosRepositorio(
      documentos[0],
      validezLegal === ParamValidezLegal.CIUDADANIA_DIGITAL
        ? AccionesParaTablaEnum.PENDIENTES_DE_APROBACION
        : AccionesParaTablaEnum.PENDIENTES_DE_FIRMA,
      participanteAuditoriaSeleccionado || null,
      usuarioAuditoria
    )

    const respuesta: [DocumentoSimpleInfoDto[], number] = [
      listaDocumentos,
      documentos[1],
    ]

    return respuesta
  }

  /**
   * Obtiene el archivo principal generado y sus archivos adjuntos, junto con sus respectivos estados de aprobación.
   * @param {string} idDocumento - El identificador único del documento para el cual se obtendrán los archivos.
   * @param {string} usuarioAuditoria - El identificador único del usuario que está actualmente autenticado.
   * @returns {Promise<Object>} - Una promesa que se resuelve en un objeto que contiene los detalles del archivo principal y sus archivos adjuntos, junto con sus respectivos estados de aprobación.
   */
  async obtenerArchivosConEstadosDeAprobacionPorIdDocumento(
    idDocumento: string,
    usuarioAuditoria: string
  ) {
    // Obtener el archivo generado(principal)
    const archivoGenerado =
      await this.aprobacionFirmaServicio.buscaArchivoGeneradoConEstadoAprobacionPorIdDocumento(
        idDocumento,
        usuarioAuditoria
      )
    // Obtener los adjuntos
    const archivosAdjuntos =
      await this.aprobacionFirmaServicio.buscaArchivosAdjuntosConEstadoAprobacionPorIdDocumento(
        idDocumento,
        usuarioAuditoria
      )

    // Formatear las respuestas para el frontend
    const rutaArchivoGenerado = path.resolve(
      String(STORAGE_NFS_PATH_DOCUMENTOS),
      archivoGenerado.nombreFisico
    )
    const archivoGeneradoProcesado: ArchivoAprobacionInfo = {
      id: archivoGenerado.id,
      nombre: archivoGenerado.nombreOriginal,
      url: `${FileService.getUrlCompleta(archivoGenerado.nombreFisico, 'archivo')}`,
      tamanioBytes: FileService.tamanioArchivo(rutaArchivoGenerado, 'auto'),
      estadoAprobacion: archivoGenerado.estadoAprobacion,
      adjuntosFirmados: archivoGenerado.adjuntosAprobadosFirmados,
    }

    const archivosAdjuntosProcesados: ArchivoAprobacionInfo[] = []

    archivosAdjuntos.forEach((adjunto) => {
      const rutaAdjunto = path.resolve(
        String(STORAGE_NFS_PATH_ADJUNTOS),
        adjunto.nombreFisico
      )
      archivosAdjuntosProcesados.push({
        id: adjunto.id,
        nombre: adjunto.nombreOriginal,
        url: `${FileService.getUrlCompleta(adjunto.nombreFisico, 'adjunto')}`,
        tamanioBytes: FileService.tamanioArchivo(rutaAdjunto, 'auto'),
        estadoAprobacion: adjunto.estadoAprobacion,
      })
    })

    return {
      generado: archivoGeneradoProcesado,
      adjuntos: archivosAdjuntosProcesados,
    }
  }

  async obtenerDatosDocumentoPorPlantilla(
    idDocumento: string,
    filtroDatosPlantilla: FiltroDatosPlantillaDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    rolAuditoria: string
  ): Promise<DocumentoDatosPlantilla> {
    // Buscamos los valores iniciales para un nuevo documento
    if (idDocumento === '0' && filtroDatosPlantilla.plantilla) {
      const { participanteSeleccionado } = this.obtenerParticipanteAuditoria(
        'para ver el documento',
        participante,
        filtroDatosPlantilla.realizarAccionComo
      )

      // VALORES PARA DUPLICAR UNA PLANTILLA
      if (filtroDatosPlantilla.duplicar) {
        const { documento } = await this.verificarDuplicarDocumento(
          filtroDatosPlantilla.duplicar,
          usuarioAuditoria,
          participante,
          filtroDatosPlantilla.realizarAccionComo
        )
        return await this.duplicarDatosDocumento(
          documento,
          filtroDatosPlantilla.idHojaRuta
        )
      }

      return await this.obtenerDatosEjemploPlantilla(
        filtroDatosPlantilla.plantilla,
        filtroDatosPlantilla.valores,
        filtroDatosPlantilla.idHojaRuta,
        participanteSeleccionado,
        usuarioAuditoria
      )
    }

    const documento =
      await this.verificaAccesoDocumentoServicio.verificaAccesoPorIdDocumento(
        idDocumento,
        {
          mensajeError: 'No tiene permisos suficientes para ver este documento',
        },
        usuarioAuditoria,
        participante,
        filtroDatosPlantilla.realizarAccionComo
      )

    const participanteAuditoriaElegido =
      this.obtenerParticipanteAuditoriaSinError(
        'para ver el documento',
        participante,
        filtroDatosPlantilla.realizarAccionComo
      )

    return await this.obtenerDatosDocumento(
      documento,
      participanteAuditoriaElegido?.participanteSeleccionado || null,
      usuarioAuditoria,
      rolAuditoria
    )
  }

  async actualizarDocumento(
    idDocumento: string,
    datos: ActualizarDatosDocumentoDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const { idTipoParticipante, nombreTipo } =
      this.obtenerParticipanteAuditoria(
        'para actualizar el documento',
        participante,
        datos.realizarAccionComo
      )

    const op = async (transaction: EntityManager) => {
      await this.consultaUsuarioInterno.verificarCargoActivoUsuario(
        usuarioAuditoria,
        idTipoParticipante,
        'actualizar el documento',
        transaction
      )

      const documento =
        await this.documentoServicio.buscarDocumentoPorIdConComponentes(
          idDocumento,
          transaction
        )

      if (!documento) {
        throw new PreconditionFailedException(Messages.DOCUMENTO_NOT_FOUND)
      }

      if (
        !EstadosDocumentosEditar.includes(documento.estado as EstadoDocumento)
      ) {
        throw new PreconditionFailedException(Messages.DOCUMENTO_NOT_UPDATE)
      }

      if (documento.idUsuarioPropietario !== usuarioAuditoria) {
        throw new PreconditionFailedException(Messages.DOCUMENTO_NO_PROPIETARIO)
      }

      const {
        valores,
        resumen,
        archivosAdjuntosNuevos,
        archivosAdjuntosEliminar,
        imagenesHTMLNuevas,
        imagenesHTMLEliminar,
      } = await this.componentesDocumentoServicio.armarDatosDocumento(
        datos.valores,
        documento.datos.map((dato) => {
          return {
            clave: dato.clave,
            valor: dato.valor,
          }
        }),
        idDocumento,
        documento.plantillaDoc.datosPlantilla,
        {
          id: documento.hojaRutaDoc.hojaRuta.id,
          origen: documento.hojaRutaDoc?.hojaRuta.origen,
          estado: documento.hojaRutaDoc?.hojaRuta.estado as EstadoHojaRuta,
          compCite: {
            hojaRuta:
              documento.hojaRutaDoc?.hojaRuta?.cite?.cite ||
              VALOR_CITE_HOJA_RUTA,
          },
        },
        false,
        documento.hojaRutaDoc.estado === EstadoHojaRutaDocumento.PENDIENTE
          ? TipoCreacionDocumento.ASOCIACION
          : TipoCreacionDocumento.CREAR,
        {
          idUsuarioPropietario: documento.idUsuarioPropietario,
          idTipo: idTipoParticipante,
          tipoParticipate: participante.tipo,
          nombreTipo: nombreTipo,
        },
        usuarioAuditoria,
        transaction,
        true
      )

      await this.flujoDocumentoServicio.participanteAsociacionHojaRuta(
        {
          estadoHojaRutaDoc: documento.hojaRutaDoc
            .estado as EstadoHojaRutaDocumento,
          id: documento.id,
          idHojaRuta: documento.hojaRutaDoc.idHojaRuta,
        },
        {
          tipo: participante.tipo,
          idTipo: idTipoParticipante,
        },
        usuarioAuditoria,
        transaction
      )

      const documentoActualizado =
        await this.documentoServicio.modificarDocumento(
          idDocumento,
          {
            valores,
            resumen,
          },
          idTipoParticipante,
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

      return documentoActualizado
    }

    return transaction
      ? await op(transaction)
      : await this.documentoServicio.runTransaction(op)
  }

  async guardarYEnviarDocumentoParaRevision(
    idDocumento: string,
    datos: GuardarEnviarDocumentoDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const op = async (transaction: EntityManager) => {
      let idDocumentoEnviar: string | null = null

      // CREAR DOCUMENTO
      if (idDocumento === '0') {
        if (!datos.idPlantilla) {
          throw new PreconditionFailedException('Se requiere la plantilla')
        }
        // CREAR DOCUMENTO ASOCIADO A HOJA DE RUTA EXISTENTE
        if (datos.idHojaRuta) {
          const datosCrearAsociadoAHojaRuta: CrearAsociarDocumentoHrDto = {
            idHojaRuta: datos.idHojaRuta,
            idPlantilla: datos.idPlantilla,
            valores: datos.valores,
            realizarAccionComo: datos.realizarAccionComo,
          }
          const { documento } =
            await this.bandejaHojaRutaServicio.crearDocumentoAsociadoAUnaHojaRuta(
              datosCrearAsociadoAHojaRuta,
              participante,
              usuarioAuditoria,
              transaction
            )
          idDocumentoEnviar = documento
        }

        // CREAR DOCUMENTO CON NUEVA HOJA DE RUTA
        else {
          if (!datos.asuntoHojaRuta) {
            throw new PreconditionFailedException(
              'Se requiere el asunto de la nueva hoja de ruta'
            )
          }

          const datosCrearConHojaRuta: CrearHojaRutaDocumentoDto = {
            asunto: datos.asuntoHojaRuta,
            idPlantilla: datos.idPlantilla,
            valores: datos.valores,
            realizarAccionComo: datos.realizarAccionComo,
            configuracion: datos.configuracion,
          }
          const { documento } =
            await this.bandejaHojaRutaServicio.crearHojaRutaConDocumento(
              datosCrearConHojaRuta,
              participante,
              usuarioAuditoria,
              transaction
            )
          idDocumentoEnviar = documento
        }
      }

      // MODIFICAR DOCUMENTO
      else {
        const datosActualizar: ActualizarDatosDocumentoDto = {
          valores: datos.valores,
          realizarAccionComo: datos.realizarAccionComo,
        }
        await this.actualizarDocumento(
          idDocumento,
          datosActualizar,
          participante,
          usuarioAuditoria,
          transaction
        )
        idDocumentoEnviar = idDocumento
      }

      // ENVIANDO PARA REVISION
      await this.flujoDocumentoServicio.enviarDocumentoParaRevision(
        idDocumentoEnviar,
        datos.realizarAccionComo,
        participante,
        usuarioAuditoria,
        transaction
      )

      return { id: idDocumentoEnviar }
    }

    return transaction
      ? await op(transaction)
      : await this.documentoServicio.runTransaction(op)
  }

  async eliminarDocumento(
    idDocumento: string,
    datos: TipoParticipanteDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const { idTipoParticipante } = this.obtenerParticipanteAuditoria(
      'para eliminar el documento',
      participante,
      datos.realizarAccionComo
    )

    const op = async (transaction: EntityManager) => {
      const documento =
        await this.documentoServicio.obtenerDocumentoParaEliminar(
          idDocumento,
          transaction
        )

      if (!documento) {
        throw new PreconditionFailedException(Messages.DOCUMENTO_NOT_FOUND)
      }

      // INACTIVAMOS A LOS PARTICIPANTES DE LA HOJA DE RUTA QUE REVISARON EL DOCUMENTO
      if (documento.estado !== EstadoDocumento.BORRADOR) {
        for (const participante of documento.participantes) {
          if (!participante.idCargo) continue

          if (
            participante.tipoParticipacion ===
              ParamTipoParticipacionDoc.PROPIETARIO ||
            participante.tipoParticipacion ===
              ParamTipoParticipacionDoc.PARA_ASOCIACION
          )
            continue

          await this.participanteHojaRutaServicio.actualizarParticipanteHojaRutaDocumentoEliminado(
            documento.hojaRutaDoc.idHojaRuta,
            documento.id,
            {
              idUsuario: participante.idUsuario,
              idCargo: participante.idCargo,
            },
            usuarioAuditoria,
            transaction
          )
        }
      } else if (documento.estado === EstadoDocumento.BORRADOR) {
        await this.participanteHojaRutaServicio.actualizarParticipanteHojaRutaDocumentoEliminado(
          documento.hojaRutaDoc.idHojaRuta,
          documento.id,
          {
            idUsuario: usuarioAuditoria,
            idCargo: idTipoParticipante,
          },
          usuarioAuditoria,
          transaction
        )
      }

      if (
        documento.hojaRutaDoc?.hojaRuta?.hojaRutaDocList?.length === 1 &&
        !documento.hojaRutaDoc?.hojaRuta?.cite?.copia
      ) {
        return await this.hojaRutaServicio.eliminarHojaRuta(
          documento.hojaRutaDoc.idHojaRuta,
          participante,
          datos.realizarAccionComo,
          usuarioAuditoria,
          transaction
        )
      }

      await this.hojaRutaServicio.actualizarAsociacionDocumento(
        {
          estado: EstadoHojaRutaDocumento.INACTIVO,
        },
        documento.hojaRutaDoc.idHojaRuta,
        idDocumento,
        usuarioAuditoria,
        transaction
      )

      return await this.documentoServicio.eliminarDocumento(
        idDocumento,
        usuarioAuditoria,
        transaction
      )
    }

    return transaction
      ? await op(transaction)
      : await this.documentoServicio.runTransaction(op)
  }

  async buscarDocumentoPorCite(cite: string) {
    const documento = await this.documentoServicio.buscarDocumentoPorCite(cite)
    if (
      documento &&
      (documento.estado === EstadoDocumento.REVISADO ||
        documento?.estado === EstadoDocumento.FIRMADO)
    ) {
      return {
        id: documento.id,
        cite: documento.cite.cite,
        asunto: documento.resumen.asunto,
      }
    } else {
      return null
    }
  }

  /**
   * Devuelve los valores iniciales de los componentes de un documento con base en la plantilla
   * @param documento
   * @param participanteSeleccionado
   * @param usuarioAuditoria - El identificador único del usuario que está actualmente autenticado.
   * @param rolAuditoria
   * @private
   */
  private async obtenerDatosDocumento(
    documento: Documento,
    participanteSeleccionado: DatosParticipanteType | null,
    usuarioAuditoria: string,
    rolAuditoria: string
  ): Promise<DocumentoDatosPlantilla> {
    const plantillaDocumento = documento.plantillaDoc.datosPlantilla

    let observaciones: Record<string, string> | undefined = undefined
    const haSidoObservado =
      documento.estado === EstadoDocumento.OBSERVADO ||
      documento.estado === EstadoDocumento.ASOCIACION_RECHAZADA

    if (haSidoObservado) {
      const revisionConObservacion = documento.revisionDoc?.revisiones.find(
        (rev) => rev.observacion && rev.estado === EstadoRevision.OBSERVADO
      )

      if (revisionConObservacion) {
        observaciones = revisionConObservacion.observacion
          ? { ...revisionConObservacion.observacion }
          : undefined
      }
    }

    const datosSolicitudSaliente = documento.solicitudSaliente

    const ultimoDatoEnvioSS =
      datosSolicitudSaliente?.datos && datosSolicitudSaliente.datos.length > 0
        ? datosSolicitudSaliente.datos[datosSolicitudSaliente.datos.length - 1]
        : null

    const entidadOrigen = await this.entidadServicio.buscarEntidadConfigurada()

    const compListaContacto = documento.datos.find((dato) =>
      dato.clave.startsWith(`${EtiquetaComponente.listaContactos}_`)
    )?.valor.valor as ValorListaContactoType | undefined

    const entidadDestino = compListaContacto
      ? compListaContacto.items?.length > 0
        ? await this.entidadServicio.buscarEntidadPorIdGobBo(
            compListaContacto.items[0].idEntidadGobBo
          )
        : null
      : null

    const primeraRespuestaSSAceptada =
      datosSolicitudSaliente?.respuesta &&
      datosSolicitudSaliente.respuesta.length > 0
        ? datosSolicitudSaliente.respuesta.find(
            (item) => item.estado === SolicitudesExternasSalidaEstado.ACEPTADO
          )
        : null

    const ultimaRespuestaSS =
      datosSolicitudSaliente?.respuesta &&
      datosSolicitudSaliente.respuesta.length > 0
        ? datosSolicitudSaliente.respuesta[
            datosSolicitudSaliente.respuesta.length - 1
          ]
        : null

    const haSidoReenviado = dayjs(ultimoDatoEnvioSS?.fecha).isAfter(
      dayjs(ultimaRespuestaSS?.fecha)
    )

    const observacion =
      (!haSidoReenviado &&
        (primeraRespuestaSSAceptada || ultimaRespuestaSS)?.respuesta.mensaje) ||
      ''

    const estadoEnvioDestino = primeraRespuestaSSAceptada
      ? SolicitudesExternasSalidaEstado.ACEPTADO
      : haSidoReenviado
        ? SolicitudesExternasSalidaEstado.PENDIENTE
        : ultimaRespuestaSS
          ? SolicitudesExternasSalidaEstado.RECHAZADO
          : SolicitudesExternasSalidaEstado.PENDIENTE

    const estadoServicioNido =
      estadoEnvioDestino === SolicitudesExternasSalidaEstado.PENDIENTE &&
      documento.estado === EstadoDocumento.FIRMADO &&
      rolAuditoria === IdRolEnum.GESTOR_SALIDA
        ? await this.obtenerEstadoNidoLondras()
        : undefined

    const fechaEnvioOrigen = ultimoDatoEnvioSS?.datosEnvio.fechaHoraEnvio
      ? ultimoDatoEnvioSS.datosEnvio.fechaHoraEnvio
      : ''

    const fechaLlegadaDestino = (
      primeraRespuestaSSAceptada || ultimaRespuestaSS
    )?.fecha
    const fechaEnvioDestino =
      !haSidoReenviado && fechaLlegadaDestino ? fechaLlegadaDestino : ''

    const respuesta: DocumentoDatosPlantilla = {
      id: documento.id,
      estado: documento.estado as EstadoDocumento,
      resumen: documento.resumen,
      cite: documento.cite?.cite || MENSAJE_DOCUMENTO_SIN_CITE,
      hojaRuta: {
        id: documento.hojaRutaDoc?.idHojaRuta,
        estado: documento.hojaRutaDoc?.hojaRuta.estado as EstadoHojaRuta,
        asunto: documento.hojaRutaDoc?.hojaRuta.asunto,
        usuarioAsociacion:
          documento.estado !== EstadoDocumento.PENDIENTE_ASOCIACION &&
          documento.hojaRutaDoc.estado === EstadoHojaRutaDocumento.PENDIENTE
            ? {
                nombre: documento.hojaRutaDoc.hojaRuta.estaCon.nombrePersona,
                titulo: documento.hojaRutaDoc.hojaRuta.estaCon.titulo || '',
              }
            : undefined,
        cite:
          documento.hojaRutaDoc?.hojaRuta.cite?.cite ||
          MENSAJE_HOJA_RUTA_SIN_CITE,
      },
      accionesPermitidas:
        await this.permisosDocumentoServicio.obtenerAccionesDocumento(
          documento,
          participanteSeleccionado
            ? {
                idTipoList: [participanteSeleccionado.idTipo],
                participacionActivaEsMAE: participanteSeleccionado.esMAE,
                tieneParticipacionActiva: true,
                tipo: participanteSeleccionado.tipo,
              }
            : null,
          usuarioAuditoria,
          rolAuditoria,
          null,
          undefined,
          'visor'
        ),
      archivoGenerado: documento.archivoGenerado
        ? {
            id: documento.archivoGenerado.id,
            nombre: documento.archivoGenerado?.nombreFisico || '',
            url: `${FileService.getUrlCompleta(documento.archivoGenerado?.nombreFisico, 'archivo')}`,
          }
        : undefined,
      ...(participanteSeleccionado && {
        valores: this.armarValoresDocumentoPlantilla(
          {
            datos: documento.datos,
            plantilla: plantillaDocumento,
          },
          documento.hojaRutaDoc.hojaRuta,
          participanteSeleccionado,
          usuarioAuditoria
        ),
        plantilla: {
          id: plantillaDocumento.id,
          nombre: plantillaDocumento.nombre,
          tipo: plantillaDocumento.tipo,
          sigla: plantillaDocumento.sigla,
          validezLegal: plantillaDocumento.validezLegal,
          multiplesPara: plantillaDocumento.multiplesPara,
          componentes: this.armarComponentesPlantillaDocumento(
            {
              componentes: plantillaDocumento.componentes,
            },
            documento.hojaRutaDoc.hojaRuta,
            {
              idTipoList: [participanteSeleccionado.idTipo],
              tipo: participanteSeleccionado.tipo,
              tieneParticipacionActiva: true,
              participacionActivaEsMAE: participanteSeleccionado.esMAE,
            },
            usuarioAuditoria
          ),
          configPagina: plantillaDocumento.configPagina,
        },
      }),
      tienePermiso: true,
      observacion: observaciones,
      configuracion: documento.config,
      solicitudExterna:
        datosSolicitudSaliente &&
        participanteSeleccionado &&
        participanteSeleccionado.tipo ===
          ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA
          ? {
              datosOrigen: ultimoDatoEnvioSS
                ? {
                    estado: SolicitudesExternasSalidaEstado.ENVIADO,
                    fecha: fechaEnvioOrigen,
                    entidad: {
                      sigla: entidadOrigen?.sigla || '-',
                      nombre: entidadOrigen?.nombre || '-',
                    },
                  }
                : {
                    estado: SolicitudesExternasSalidaEstado.PENDIENTE,
                    fecha: '',
                    entidad: {
                      sigla: entidadOrigen?.sigla || '-',
                      nombre: entidadOrigen?.nombre || '-',
                    },
                  },
              datosDestino: {
                estado: estadoEnvioDestino,
                fecha: fechaEnvioDestino,
                observacion,
                entidad: {
                  sigla: entidadDestino?.sigla || '-',
                  nombre: entidadDestino?.nombre || '-',
                },
                estadoServicio: estadoServicioNido,
              },
            }
          : undefined,
    }

    return respuesta
  }

  private async obtenerEstadoNidoLondras() {
    if (
      this.jwtServicio.decode(process.env.NIDO_LONDRAS_TOKEN || '') === null
    ) {
      this.logger.warn(
        'No se pudo decodificar el token de Nido Londras, el servicio no está disponible'
      )
      return {
        activo: false,
        mensaje: 'Servicio no disponible',
      }
    }

    const { finalizado } = await this.nidoLondraServicio.verificaEstado()
    return finalizado
      ? {
          activo: true,
          mensaje: 'Servicio activo',
        }
      : {
          activo: false,
          mensaje: 'Servicio no disponible',
        }
  }

  private async obtenerDatosEjemploPlantilla(
    idPlantilla: string,
    valores: boolean | undefined,
    idHojaRuta: string | undefined,
    participanteSeleccionado: DatosParticipanteType,
    usuarioAuditoria: string
  ) {
    const datosPlantilla =
      await this.plantillaServicio.obtenerPlantillaPorId(idPlantilla)

    const compCite = datosPlantilla.componentesPlantilla.find(
      (componente) => componente.componente.etiqueta === EtiquetaComponente.cite
    )

    let datosHojaRuta: HojaRutaDetalleDocumento | null = null
    if (idHojaRuta) {
      const hojaRuta =
        await this.hojaRutaServicio.buscarHojaRutaPorId(idHojaRuta)
      if (hojaRuta) {
        datosHojaRuta = {
          cite: hojaRuta.cite?.cite || MENSAJE_HOJA_RUTA_SIN_CITE,
          id: hojaRuta.id,
          estado: hojaRuta.estado as EstadoHojaRuta,
          asunto: hojaRuta.asunto || '',
          estaConParticipante:
            hojaRuta.estaCon.idUsuario === usuarioAuditoria &&
            hojaRuta.estaCon.idTipo === participanteSeleccionado.idTipo,
        }
      }
    }

    const respuesta: DocumentoDatosPlantilla = {
      id: '0',
      estado: EstadoDocumento.BORRADOR,
      resumen: '',
      cite: MENSAJE_DOCUMENTO_SIN_CITE,
      hojaRuta: datosHojaRuta
        ? datosHojaRuta
        : {
            id: '0',
            estado: EstadoHojaRuta.CREADO,
            asunto: '',
            cite:
              compCite?.componente.valorEjemplo.valor['hojaRuta'] ||
              VALOR_CITE_HOJA_RUTA,
          },
      valores: {},
      tienePermiso: true,
      accionesPermitidas: {
        tabla: [
          PermisosDocumentoTablaEnum.EDITAR,
          PermisosDocumentoTablaEnum.VER,
        ],
        visor: [],
        editor: [
          PermisosEditorDocumento.ENVIAR,
          PermisosEditorDocumento.GUARDAR,
        ],
      },
      plantilla: {
        id: datosPlantilla.id,
        nombre: datosPlantilla.nombre,
        tipo: datosPlantilla.tipo,
        sigla: datosPlantilla.sigla,
        validezLegal: datosPlantilla.validezLegal,
        multiplesPara: datosPlantilla.multiplesPara,
        componentes: datosPlantilla.componentesPlantilla.reduce(
          (nuevoValor, dato) => {
            if (
              datosHojaRuta &&
              !datosHojaRuta?.estaConParticipante &&
              dato.componente.etiqueta ===
                EtiquetaComponente.derivacionAutomatica
            ) {
              return nuevoValor
            }

            nuevoValor[`${dato.componente.etiqueta}_${dato.posicion}`] = {
              etiqueta: dato.componente.etiqueta,
              posicion: dato.posicion,
              config: dato.config,
            }
            return nuevoValor
          },
          {}
        ),
        configPagina: datosPlantilla.configPagina,
      },
    }
    if (!valores) {
      respuesta.valores = datosPlantilla.componentesPlantilla.reduce(
        (nuevoValor, dato) => {
          if (dato.componente.etiqueta === EtiquetaComponente.archivoAdjunto) {
            nuevoValor[`${dato.componente.etiqueta}_${dato.posicion}`] = {
              archivos: dato.componente.valorEjemplo.valor['archivos'].map(
                (arch) => ({
                  ...arch,
                  url: `${process.env.URL_BACKEND}documentos/adjunto/demo`,
                })
              ),
            }
            return nuevoValor
          }

          nuevoValor[`${dato.componente.etiqueta}_${dato.posicion}`] =
            dato.componente.valorEjemplo.valor
          return nuevoValor
        },
        {}
      )

      return respuesta
    }

    respuesta.valores =
      await this.componentesDocumentoService.armarDatosInicialesDocumentoPlantilla(
        datosPlantilla.componentesPlantilla.map((item) => {
          return {
            config: item.config,
            configInicial: item.componente.configInicial,
            etiqueta: item.componente.etiqueta,
            id: item.id,
            idComponente: item.componente.id,
            posicion: item.posicion,
            valorEjemplo: item.componente.valorEjemplo,
            valorInicial: item.componente.valorInicial,
          }
        }),
        datosHojaRuta,
        participanteSeleccionado,
        usuarioAuditoria
      )
    return respuesta
  }

  private async datosDocumentosHojaRuta(
    datosDocumentos: Documento[],
    participanteHojaRuta: {
      hojaRutaEstaConmigo: boolean
      participeEnHojaRuta: boolean
    },
    idDocumentoPrincipal: string,
    todasParticipaciones: TodasParticipacionesType,
    usuarioAuditoria: string,
    rolAuditoria: string
  ) {
    const documentosHojaRuta: DocumentoInfo[] = []

    for (const documento of datosDocumentos) {
      const archivosAdjuntos: ArchivoAdjuntoDocumentoInfo[] =
        this.componentesDocumentoService.obtenerArchivosAdjuntos(
          documento.id,
          documento.plantillaDoc.datosPlantilla,
          documento.datos
        )

      const revisionDocumentoPendiente = [
        EstadoDocumento.PENDIENTE_ASOCIACION,
        EstadoDocumento.EN_REVISION,
      ].includes(documento.estado as EstadoDocumento)
        ? documento.revisionDoc?.revisiones?.find(
            (rev) =>
              rev.estado === EstadoRevision.PENDIENTE &&
              documento.revisionDoc?.cicloActual === rev.nroCiclo &&
              (rev.participanteDoc.idUsuario === usuarioAuditoria ||
                (todasParticipaciones.tipo === ParamTipoParticipanteHR.CARGO &&
                  rev.participanteDoc.idUsuario === usuarioAuditoria))
          )
        : undefined

      const documentoExternoPendienteEnvio =
        [
          SolicitudesExternasSalidaEstado.PENDIENTE,
          SolicitudesExternasSalidaEstado.RECHAZADO,
        ].includes(documento.solicitudSaliente?.estadoSolicitud) &&
        rolAuditoria === IdRolEnum.GESTOR_SALIDA &&
        (documento.hojaRutaDoc?.hojaRuta?.estado ===
          EstadoHojaRuta.EN_PROCESO ||
          documento.hojaRutaDoc?.hojaRuta?.estado === EstadoHojaRuta.CREADO)

      const requiereAtencion =
        (documento.idUsuarioPropietario === usuarioAuditoria &&
          (documento.estado === EstadoDocumento.BORRADOR ||
            documento.estado === EstadoDocumento.OBSERVADO ||
            documento.estado === EstadoDocumento.ASOCIACION_RECHAZADA)) ||
        !!revisionDocumentoPendiente ||
        documentoExternoPendienteEnvio

      const datoDocumento: DocumentoInfo = {
        id: documento.id,
        cite: documento.cite?.cite || MENSAJE_DOCUMENTO_SIN_CITE,
        asunto: (documento.resumen?.asunto as string) || 'SIN ASUNTO',
        clasificacion: documento.resumen?.clasificacion || 'SIN CLASIFICACIÓN',
        estado: documento.estado,
        accionesPermitidas:
          await this.permisosDocumentoServicio.obtenerAccionesDocumento(
            documento,
            todasParticipaciones,
            usuarioAuditoria,
            null,
            null,
            participanteHojaRuta,
            'tabla'
          ),
        archivoGenerado: documento.archivoGenerado
          ? {
              id: documento.archivoGenerado?.id,
              nombreUUID: documento.archivoGenerado
                ? `${documento.archivoGenerado.nombreFisico}.pdf`
                : '',
              nombre: documento.archivoGenerado?.nombreFisico || '',
              url: `${FileService.getUrlCompleta(documento.archivoGenerado?.nombreFisico, 'archivo')}`,
            }
          : null,
        adjuntos: archivosAdjuntos,
        fechaModificacion: dayjs(documento.fechaModificacion).format(
          'YYYY-MM-DD'
        ),
        tipoPlantilla: documento.plantillaDoc.datosPlantilla.tipo,
        tipoDocumento: documento.plantillaDoc.datosPlantilla.nombre,
        documentoPrincipal: idDocumentoPrincipal === documento.id,
        requiereAtencion: requiereAtencion,
        fechaCreacion: dayjs(documento.fechaCreacion).format('YYYY-MM-DD'),
        ...(todasParticipaciones.tipo ===
          ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA &&
          documento.solicitudSaliente && {
            estadoSolicitudExterna:
              documento.solicitudSaliente.estadoSolicitud || undefined,
          }),
      }

      documentosHojaRuta.push(datoDocumento)
    }

    return documentosHojaRuta
  }

  private async datosDocumentosCompartidosHojaRuta(
    datosDocumentos: Documento[],
    participanteSeleccionado: DatosParticipanteType | null,
    usuarioAuditoria: string
  ) {
    const documentosHojaRuta: DocumentoInfo[] = []

    for (const documento of datosDocumentos) {
      const archivosAdjuntos: ArchivoAdjuntoDocumentoInfo[] =
        this.componentesDocumentoService.obtenerArchivosAdjuntos(
          documento.id,
          documento.plantillaDoc.datosPlantilla,
          documento.datos
        )

      const datoDocumento: DocumentoInfo = {
        id: documento.id,
        cite: documento.cite?.cite || MENSAJE_DOCUMENTO_SIN_CITE,
        asunto: (documento.resumen?.asunto as string) || 'SIN ASUNTO',
        clasificacion: documento.resumen?.clasificacion || 'SIN CLASIFICACIÓN',
        estado: documento.estado,
        accionesPermitidas:
          await this.permisosDocumentoServicio.obtenerAccionesDocumento(
            documento,
            participanteSeleccionado
              ? {
                  idTipoList: [participanteSeleccionado.idTipo],
                  tieneParticipacionActiva: true,
                  participacionActivaEsMAE: participanteSeleccionado.esMAE,
                  tipo: participanteSeleccionado.tipo,
                }
              : null,
            usuarioAuditoria,
            null,
            AccionesParaTablaEnum.ACCESOS,
            {
              hojaRutaEstaConmigo: false,
              participeEnHojaRuta: false,
              meCompartieron: true,
            },
            'tabla'
          ),
        archivoGenerado: documento.archivoGenerado
          ? {
              id: documento.archivoGenerado?.id,
              nombreUUID: documento.archivoGenerado
                ? `${documento.archivoGenerado.nombreFisico}.pdf`
                : '',
              nombre: documento.archivoGenerado?.nombreFisico || '',
              url: `${FileService.getUrlCompleta(documento.archivoGenerado?.nombreFisico, 'archivo')}`,
            }
          : null,
        adjuntos: archivosAdjuntos,
        fechaModificacion: dayjs(documento.fechaModificacion).format(
          'YYYY-MM-DD'
        ),
        tipoPlantilla: documento.plantillaDoc.datosPlantilla.tipo,
        tipoDocumento: documento.plantillaDoc.datosPlantilla.nombre,
        documentoPrincipal: false,
        requiereAtencion: false,
        fechaCreacion: dayjs(documento.fechaCreacion).format('YYYY-MM-DD'),
      }

      documentosHojaRuta.push(datoDocumento)
    }

    return documentosHojaRuta
  }

  private armarValoresDocumentoPlantilla(
    documento: {
      datos: DatoDocumento[]
      plantilla: DatosPlantillaDocumentoDto
    },
    hojaRuta: {
      id: string
      estado: string
      solicitante: ParamSolicitante
      origen: OrigenHojaRuta
      estaCon: ParticipanteHojaRutaJSON
    },
    participanteSeleccionado: DatosParticipanteType,
    usuarioAuditoria: string
  ) {
    const { componenteArchivosAdjuntos } =
      this.verificarComponentesPlantillaDocumento(
        {
          componentes: documento.plantilla.componentes,
        },
        hojaRuta,
        {
          idTipoList: [participanteSeleccionado.idTipo],
          tieneParticipacionActiva: true,
          tipo: participanteSeleccionado.tipo,
          participacionActivaEsMAE: participanteSeleccionado.esMAE,
        },
        usuarioAuditoria
      )

    // ARMAMOS LOS VALORES QUE PUEDE OBTENER EL USUARIO
    return documento.datos.reduce((nuevoValor, dato) => {
      if (
        dato.clave ===
        `${componenteArchivosAdjuntos?.componente?.componente.etiqueta}_${componenteArchivosAdjuntos?.componente?.posicion}`
      ) {
        // AGREGAR LA URL DE LOS ARCHIVOS ADJUNTOS
        const valorArchivosAdjuntos = dato.valor.valor['archivos'].map(
          (archivo) => {
            return {
              ...archivo,
              url: `${FileService.getUrlCompleta(archivo.nombreUUID, 'adjunto')}`,
            }
          }
        )
        nuevoValor[dato.clave] = { archivos: valorArchivosAdjuntos }
        return nuevoValor
      }

      nuevoValor[dato.clave] = dato.valor.valor
      return nuevoValor
    }, {})
  }

  private verificarComponentesPlantillaDocumento(
    plantilla: {
      componentes: ValorComponentesDto[]
    },
    hojaRuta: {
      id: string
      estado: string
      solicitante: ParamSolicitante
      origen: OrigenHojaRuta
      estaCon: ParticipanteHojaRutaJSON
    },
    todasParticipaciones: TodasParticipacionesType,
    usuarioAuditoria: string
  ) {
    // VERIFICAMOS SI DEBE APARECER EL COMPONENTE DE DERIVACIÓN AUTOMÁTICA
    const componenteDerivacionAutomatica = plantilla.componentes.find(
      (comp) =>
        comp.componente.etiqueta === EtiquetaComponente.derivacionAutomatica
    )

    const componenteArchAdjunto = plantilla.componentes.find(
      (comp) => comp.componente.etiqueta === EtiquetaComponente.archivoAdjunto
    )

    let puedeDerivarAutomaticamente = false

    if (componenteDerivacionAutomatica) {
      const hojaRutaEstaConParticipante =
        hojaRuta.estaCon?.idUsuario === usuarioAuditoria &&
        todasParticipaciones.idTipoList.includes(hojaRuta.estaCon.idTipo) &&
        todasParticipaciones.tipo === hojaRuta.estaCon.tipo

      if (
        hojaRutaEstaConParticipante &&
        todasParticipaciones.tieneParticipacionActiva
      ) {
        puedeDerivarAutomaticamente = true
      }
    }

    // COMPONENTE PARA RESPONDER A UN CIUDADANO POR VENTANILLA DIGITAL
    const componenteRespuestaCiudadano = plantilla.componentes.find(
      (comp) =>
        comp.componente.etiqueta === EtiquetaComponente.respuestaCiudadano
    )

    let puedeResponderCiudadano = false
    if (
      componenteRespuestaCiudadano &&
      hojaRuta.solicitante !== ParamSolicitante.USUARIO_INTERNO &&
      hojaRuta.origen === OrigenHojaRuta.EXTERNO_DIGITAL &&
      hojaRuta.estado === EstadoHojaRuta.EN_PROCESO
    ) {
      puedeResponderCiudadano = true
    }

    return {
      componenteDerivacionAutomatica: {
        componente: componenteDerivacionAutomatica,
        puedeDerivarAutomaticamente,
      },
      componenteRespuestaCiudadano: {
        componente: componenteRespuestaCiudadano,
        puedeResponderCiudadano,
      },
      componenteArchivosAdjuntos: {
        componente: componenteArchAdjunto,
      },
    }
  }

  private armarComponentesPlantillaDocumento(
    plantilla: {
      componentes: ValorComponentesDto[]
    },
    hojaRuta: {
      id: string
      estado: string
      solicitante: ParamSolicitante
      origen: OrigenHojaRuta
      estaCon: ParticipanteHojaRutaJSON
    },
    todasParticipaciones: TodasParticipacionesType,
    usuarioAuditoria: string
  ) {
    const { componenteDerivacionAutomatica } =
      this.verificarComponentesPlantillaDocumento(
        plantilla,
        hojaRuta,
        todasParticipaciones,
        usuarioAuditoria
      )

    // ARMAMOS LOS COMPONENTES QUE PUEDE VER EL USUARIO
    return plantilla.componentes.reduce((nuevoValor, dato) => {
      if (
        !componenteDerivacionAutomatica.puedeDerivarAutomaticamente &&
        dato.componente.etiqueta === EtiquetaComponente.derivacionAutomatica
      ) {
        return nuevoValor
      }

      nuevoValor[`${dato.componente.etiqueta}_${dato.posicion}`] = {
        etiqueta: dato.componente.etiqueta,
        posicion: dato.posicion,
        config: dato.config,
      }
      return nuevoValor
    }, {})
  }

  private async armarListaDocumentosRepositorio(
    documentos: Documento[],
    paraTabla: AccionesParaTablaEnum,
    participanteSeleccionado: DatosParticipanteType | null,
    usuarioAuditoria: string,
    buscarCreadoPor?: boolean
  ) {
    const listaDocumentos: DocumentoSimpleInfoDto[] = []
    for (const documento of documentos) {
      const plantillaDocumento = documento.plantillaDoc.datosPlantilla

      const archivosAdjuntos: ArchivoAdjuntoDocumentoInfo[] =
        this.componentesDocumentoService.obtenerArchivosAdjuntos(
          documento.id,
          plantillaDocumento,
          documento.datos
        )

      const participacionDocumento = documento.participantes
        .sort((a, b) => Number(a.id) - Number(b.id))
        .find((participante) => participante.idUsuario === usuarioAuditoria)

      const participantePropietario = documento.participantes.find(
        (participante) =>
          participante.tipoParticipacion ===
          ParamTipoParticipacionDoc.PROPIETARIO
      )

      let cargoUsuarioPropietario = ''
      if (
        participantePropietario &&
        participantePropietario.idCargo &&
        buscarCreadoPor
      ) {
        const cargoPropietario =
          await this.usuarioCargoServicio.buscarAsignacion(
            documento.idUsuarioPropietario,
            participantePropietario.idCargo
          )
        if (cargoPropietario) {
          cargoUsuarioPropietario = cargoPropietario.cargo.nombre
        }
      }

      const usuarioPropietarioParticipante =
        participacionDocumento?.idUsuario === documento.idUsuarioPropietario

      const tamanioBytesTotalDocumento: number =
        Number(
          documento.tamanioArchivosAdjuntos > 0 &&
            usuarioPropietarioParticipante
            ? documento.tamanioArchivosAdjuntos
            : 0
        ) + Number(documento.tamanioArchivoGenerado)

      listaDocumentos.push({
        id: documento.id,
        cite: documento.cite?.cite || MENSAJE_DOCUMENTO_SIN_CITE,
        asunto: (documento.resumen['asunto'] as string) || '',
        clasificacion: (documento.resumen['clasificacion'] as string) || '',
        estado: documento.estado as EstadoDocumento,
        fechaCreacion: dayjs(documento.fechaCreacion).format('YYYY-MM-DD'),
        tipo: plantillaDocumento?.nombre,
        fechaModificacion: dayjs(documento.fechaModificacion).format(
          'YYYY-MM-DD'
        ),
        archivoGenerado: documento.archivoGenerado
          ? {
              id: documento.archivoGenerado?.id,
              nombre: documento.archivoGenerado?.nombreFisico || '',
              url: `${process.env.URL_BACKEND}documentos/archivo/${documento.archivoGenerado?.nombreFisico}`,
            }
          : null,
        adjuntos: archivosAdjuntos,
        hojaRuta: {
          id: documento.hojaRutaDoc?.idHojaRuta,
          asunto: documento.hojaRutaDoc?.hojaRuta?.asunto,
          cite: documento.hojaRutaDoc?.hojaRuta?.cite?.cite,
          esCopia: documento.hojaRutaDoc?.hojaRuta?.cite?.copia || false,
          citeHojaRutaPadre:
            documento.hojaRutaDoc.hojaRuta?.hojaRutaPadre?.cite?.cite ||
            undefined,
        },

        tamanioMegaBytes: UtilService.convertBytesToMB(
          tamanioBytesTotalDocumento
        ),
        tipoParticipacion: participacionDocumento
          ? MensajeParticipacionDocumento[
              participacionDocumento.tipoParticipacion
            ]
          : MensajeParticipacionDocumento.NINGUNA,
        validezLegal:
          documento.plantillaDoc?.datosPlantilla?.validezLegal ||
          ParamValidezLegal.CIUDADANIA_DIGITAL,
        accionesPermitidas:
          await this.permisosDocumentoServicio.obtenerAccionesDocumento(
            documento,
            participanteSeleccionado
              ? {
                  idTipoList: [participanteSeleccionado.idTipo],
                  tieneParticipacionActiva: true,
                  participacionActivaEsMAE: participanteSeleccionado.esMAE,
                  tipo: participanteSeleccionado.tipo,
                }
              : null,
            usuarioAuditoria,
            null,
            paraTabla,
            undefined,
            'tabla'
          ),
        creadoPor: documento.usuarioPropietario
          ? {
              id: documento.usuarioPropietario.id,
              nombreCompleto: UtilService.armarNombreCompleto(
                documento.usuarioPropietario.persona
              ),
              cargo: cargoUsuarioPropietario,
              genero: documento.usuarioPropietario.persona.genero,
              srcFoto: documento.usuarioPropietario.persona.fotoPerfil
                ? UtilService.armarURLSegura(
                    String(process.env.URL_BACKEND),
                    `storage/foto-perfil`,
                    documento.usuarioPropietario.persona.fotoPerfil
                  )
                : undefined,
            }
          : undefined,
      })
    }

    return listaDocumentos
  }

  private async procesarImagenesDocumentoDuplicar(
    contenidoHTML: string
  ): Promise<string> {
    // IDENTIFICAMOS TODAS LAS IMAGENES QUE EXISTAN EN EL CONTENIDO
    const imagesInContent: string[] =
      UtilService.obtenerImagenesContenidoHTML(contenidoHTML)

    const imagesNew = imagesInContent.filter((src) =>
      src.startsWith(String(process.env.URL_BACKEND))
    )

    const getFileName = (url: string) => url.split('/').pop() || ''

    const obtenerExtension = (nombreArchivo: string) =>
      path.extname(nombreArchivo).slice(1)

    // MODIFICAMOS LA RUTA PARA QUE APUNTE A LA CARPETA TEMPORAL
    const modifyImagePath = (src: string) => {
      const fileName = getFileName(src)
      if (!fileName) return src

      const newUrl = FileService.getUrlCompleta(fileName, 'temporal')
      return newUrl
    }

    // CLONAMOS TODAS LAS IMÁGENES A LA CARPETA TEMPORAL
    let htmlModificado: string = contenidoHTML
    for (const src of imagesNew) {
      try {
        const nameImage = getFileName(src)
        const extensionFile = obtenerExtension(nameImage)
        const newName = `${sha256(uuid())}.${extensionFile}`
        const pathDestinoDuplicado = path.resolve(
          STORAGE_NFS_PATH_TEMPORAL,
          extensionFile,
          newName
        )

        this.logger.info('Clonando imagen de documento', {
          src,
          nameImage,
          destino: pathDestinoDuplicado,
        })

        await FileService.copyFile(
          path.resolve(STORAGE_NFS_PATH_IMAGE_HTML, nameImage),
          pathDestinoDuplicado
        )

        const srcModificado = src.replace(nameImage, newName)
        const newSrc = modifyImagePath(srcModificado)
        // Reemplazar la ruta antigua con la nueva en el HTML
        htmlModificado = htmlModificado.replace(
          `src="${src}"`,
          `src="${newSrc}"`
        )
      } catch (error) {
        this.logger.error('Error al clonar la imagen del contenido HTML', error)
        throw new Error('Hubo un problema al clonar las imágenes del documento')
      }
    }
    return htmlModificado
  }
}
