import {
  Injectable,
  NotFoundException,
  PreconditionFailedException,
} from '@nestjs/common'
import { BaseService } from '../../../../common/base'
import {
  CANTIDAD_MAXIMA_SOLICITUDES_BORRADOR_PARA_VDIGITAL,
  CANTIDAD_SOLICITUDES_ANULADAS_POR_DIA,
  CLASIFICIACION_DOCUMENTO_VENTANILLA_DIGITAL,
  EJS_TEMPLATES_PATH,
  ID_PLANTILLA_DOCUMENTO_EXTERNO_DIGITAL,
  ProveidosFijos,
  STORAGE_NFS_PATH_DOCUMENTOS,
  USUARIO_SISTEMA,
  VENTANILLA_DIGITAL,
} from '../../../../common/constants'
import { PlantillaService } from '../../../admin/plantillas/service'
import {
  ComponentesDocumentoService,
  DocumentoService,
} from '../../documentos/service'
import { HojaRutaService } from '../../hojas-ruta/service'
import {
  ArmarDocumentoExternoDto,
  CrearSolicitudCiudadanoDto,
  DetalleSolicitudDto,
  ModificarSolicitudCiudadanoDto,
} from '../dto'
import { DerivacionService } from '../../derivaciones/service'
import { EntityManager } from 'typeorm'
import { EtiquetaComponente } from '../../../componentes'
import { FileService } from '../../../../common/lib/file.service'
import ejs from 'ejs'
import path from 'path'
import {
  ConfigArchivoAdjunto,
  ValorArchivoAdjunto,
} from '../../../componentes/archivo-adjunto/types'
import { ValorFlujoAprobacionInvisible } from '../../../componentes/flujo-aprobacion-invisible/types'
import {
  VALOR_CITE_DOCUMENTO,
  VALOR_CITE_HOJA_RUTA,
  VALOR_CODIGO,
  VALOR_FECHA,
  ValorCite,
} from '../../../componentes/cite/types'
import { UsuarioExtendidoService } from '../../../../core/usuario/service/usuarioExtendido.service'
import { UtilService } from '../../../../common/lib/util.service'
import { TipoPermisosDerivacionEnum } from '../../../admin/permisos-derivacion/constant'
import { PermisosConfiguracionesService } from '../../../admin/permisos-derivacion/service'
import {
  DestinatarioDerivacionItem,
  ValorDerivacionAutomatica,
} from '../../../componentes/derivacion-automatica/types'
import {
  ParamSolicitante,
  ParamTipoParticipacionDoc,
  ParamTipoParticipanteHR,
  ParamValidezLegal,
} from '../../../../common/constants/parametro.enum'
import { CiudadanoEntidadService } from '../../../admin/ciudadano-entidad/service'
import { DatoDto, DatosPlantillaDocumentoDto } from '../../documentos/dto'
import { OrigenCite } from '../../gestor-cites/constant'
import dayjs from 'dayjs'
import { GestorCiteService } from '../../gestor-cites/service'
import { ActualizarHojaRutaDto, FiltroHojasRutaDto } from '../../hojas-ruta/dto'
import {
  EstadoHojaRuta,
  OrigenHojaRuta,
  RealizarAccionComo,
} from '../../hojas-ruta/constant'
import { ParticipanteAuditoria } from '../../../../common/dto/abstract-controller.dto'
import { TipoDerivacion } from '../../derivaciones/dto/derivar-hoja-ruta.dto'
import { Messages } from '../../../../common/constants/response-messages'
import { EstadoDocumento, ResumenJSON } from '../../documentos/constant'
import { Documento, ParticipanteDoc } from '../../documentos/entity'
import { RevisionDocService } from '../../revisiones-doc/service'
import { EstadoRevision } from '../../revisiones-doc/contant'
import { DatoJSON, EstadoPlantilla } from '../../../admin/plantillas/constant'
import { AprobacionFirmaService } from '../../aprobaciones-firmas/service'
import { UsuarioService } from '../../../../core/usuario/service/usuario.service'
import { AprobacionDocumentoService } from '../../../aprobacion-documento/service/aprobacion-documento.service'
import { RespuestaCiudadanoService } from '../../../componentes/respuesta-ciudadano/respuesta-ciudadano.service'
import { RespuestaCiudadanoType } from '../../../componentes/respuesta-ciudadano/types'
import { VentanillaService } from '../../../admin/ventanillas/service'
import { VentanillaEstado } from '../../../admin/ventanillas/constant'
import { EntidadService } from '../../../admin/entidades/service'
import { configPorOrigen } from '../../../../common/constants/config-global'
import { sanitizarTexto } from '../../../../common/lib/sanitizarHTML.service'
import {
  ArchivoAdjuntoService,
  ProcesarArchivoType,
} from '../../../componentes/archivo-adjunto/archivo-adjunto.service'
import { UploadExtension } from '../../../storage/constant'
import { ClasificacionService } from '../../../componentes/clasificacion'
import { OrigenUploadFile } from '../../../storage/dto/subir-archivos.dto'

@Injectable()
export class SolicitudCiudadanoService extends BaseService {
  constructor(
    private hojaRutaServicio: HojaRutaService,
    private documentoServicio: DocumentoService,
    private plantillaServicio: PlantillaService,
    private derivacionServicio: DerivacionService,
    private usuarioExtendidoServicio: UsuarioExtendidoService,
    private permisosConfiguracionesService: PermisosConfiguracionesService,
    private usuarioServicio: UsuarioService,
    private ciudadanoEntidadServicio: CiudadanoEntidadService,
    private gestorCiteServicio: GestorCiteService,
    private revisionDocServicio: RevisionDocService,
    private aprobacionFirmaServicio: AprobacionFirmaService,
    private aprobacionDocumentoService: AprobacionDocumentoService,
    private componentesDocumentoServicio: ComponentesDocumentoService,
    private respuestaCiudadanoServicio: RespuestaCiudadanoService,
    private ventanillaServicio: VentanillaService,
    private entidadServicio: EntidadService,
    private archivoAdjuntoServicio: ArchivoAdjuntoService,
    private clasificacionServicio: ClasificacionService
  ) {
    super()
  }

  async listarHojasRutaPendientes(
    filtro: FiltroHojasRutaDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string
  ) {
    return await this.hojaRutaServicio.listarHojasRutaTipoParticipante(
      {
        hojaRuta: filtro.hojaRuta,
        asunto: filtro.asunto,
        estado:
          filtro.estado && filtro.estado?.length > 0
            ? filtro.estado
            : [
                EstadoHojaRuta.CREADO,
                EstadoHojaRuta.NUEVO,
                EstadoHojaRuta.EN_PROCESO,
                EstadoHojaRuta.CERRADO,
              ],
        fechaIniSolicitud: filtro.fechaIniSolicitud,
        fechaFinSolicitud: filtro.fechaFinSolicitud,
        descendente: filtro.descendente,
        orden: filtro.orden,
        sentido: filtro.sentido,
        saltar: filtro.saltar,
        limite: filtro.limite,
        pagina: filtro.pagina,
      },
      participante,
      usuarioAuditoria
    )
  }

  async listarHojasRutaAtendidas(
    filtro: FiltroHojasRutaDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string
  ) {
    return await this.hojaRutaServicio.listarHojasRutaAtendidas(
      undefined,
      {
        ...filtro,
        estado: [EstadoHojaRuta.CERRADO],
        descendente: filtro.descendente,
        orden: filtro.orden,
        sentido: filtro.sentido,
        saltar: filtro.saltar,
      },
      participante,
      usuarioAuditoria
    )
  }

  async obtenerPlantillaSolicitudCiudadano(rolAuditoria: string) {
    const plantilla = await this.plantillaServicio.obtenerPlantillaComponentes(
      ID_PLANTILLA_DOCUMENTO_EXTERNO_DIGITAL
    )
    if (!plantilla) {
      throw new NotFoundException(Messages.PLANTILLA_NOT_FOUND)
    }

    if (plantilla.estado !== EstadoPlantilla.PUBLICADO) {
      throw new NotFoundException(Messages.PLANTILLA_EXTERNA_DIGITAL_NOT_ACTIVE)
    }

    const configGlobal =
      configPorOrigen(rolAuditoria)[OrigenUploadFile.VENTANILLA_DIGITAL]
    return {
      cantidad: configGlobal.cantidadMaximaArchivos,
      tamanioMaximoBytes: configGlobal.tamanioMaximo,
    }
  }

  async crearSolicitud(
    datos: CrearSolicitudCiudadanoDto,
    origenFile: OrigenUploadFile,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    rolAuditoria: string | undefined,
    transaction?: EntityManager
  ) {
    this.verificarDatosSolicitud(datos, usuarioAuditoria)

    if (origenFile !== OrigenUploadFile.NIDO_LONDRAS) {
      const solicitudesPendientes =
        await this.hojaRutaServicio.listarHojasRutasPorEstado(
          [EstadoHojaRuta.CREADO, EstadoHojaRuta.NUEVO],
          undefined,
          participante,
          usuarioAuditoria
        )

      if (
        solicitudesPendientes.length >=
        CANTIDAD_MAXIMA_SOLICITUDES_BORRADOR_PARA_VDIGITAL
      ) {
        throw new PreconditionFailedException(Messages.SOLICITUD_MAXIMA_CREADAS)
      }
    }

    if (participante.datosParticipante.length > 1) {
      throw new PreconditionFailedException(
        'El usuario tiene más de 1 entidad activa'
      )
    }

    const { participanteSeleccionado } = this.obtenerParticipanteAuditoria(
      'para crear una solicitud.',
      participante
    )

    const plantilla = await this.plantillaServicio.obtenerPlantillaComponentes(
      ID_PLANTILLA_DOCUMENTO_EXTERNO_DIGITAL,
      transaction
    )

    if (!plantilla) {
      throw new NotFoundException(Messages.PLANTILLA_NOT_FOUND)
    }

    if (plantilla.estado !== EstadoPlantilla.PUBLICADO) {
      throw new NotFoundException(Messages.PLANTILLA_EXTERNA_DIGITAL_NOT_ACTIVE)
    }

    let entidad: null | { nombre: string } = null
    if (datos.solicitante === ParamSolicitante.ENTIDAD_PUBLICA) {
      entidad =
        usuarioAuditoria === USUARIO_SISTEMA && datos.idEntidadGobBo
          ? await this.obtenerEntidadPublicaPorIdGobBo(
              datos.idEntidadGobBo,
              transaction
            )
          : await this.obtenerEntidadPublicaPorUsuario(
              usuarioAuditoria,
              transaction
            )
    }

    const {
      valores,
      archivosTemporalesParaMover,
      archivosParaEliminar,
      resumen,
    } = await this.armarDocumentoExterno(
      {
        ...datos,
        clasificacion: CLASIFICIACION_DOCUMENTO_VENTANILLA_DIGITAL,
        nombreEntidadGobBo: entidad?.nombre,
        institucion: entidad ? entidad.nombre : datos.institucion,
      },
      origenFile,
      plantilla,
      undefined,
      {
        idTipo: participanteSeleccionado.idTipo,
        tipo: participanteSeleccionado.tipo,
        nombreTipo: participanteSeleccionado.nombreTipo,
      },
      true,
      usuarioAuditoria,
      rolAuditoria,
      transaction
    )

    const op = async (transaction: EntityManager) => {
      const { nuevoDocumento } = await this.documentoServicio.crearDocumento(
        {
          valores: valores,
          resumen: resumen,
          idOrganismo: null,
          datosPlantilla: plantilla,
        },
        null,
        usuarioAuditoria,
        transaction
      )

      const usuario = await this.usuarioExtendidoServicio.obtenerInfoPersona(
        usuarioAuditoria,
        transaction
      )

      if (!usuario) {
        throw new PreconditionFailedException(Messages.USER_NOT_FOUND)
      }

      const datosParticipante = {
        idTipoParticipante: participanteSeleccionado.idTipo,
        idUsuario: usuarioAuditoria,
        tipoParticipante: participanteSeleccionado.tipo,
        titulo:
          datos.solicitante === ParamSolicitante.ENTIDAD_PRIVADA
            ? datos.institucion || ''
            : datos.solicitante === ParamSolicitante.PERSONA_NATURAL
              ? 'Ciudadano'
              : participanteSeleccionado.nombreTipo,
        participanteInterino: participanteSeleccionado.esInterino,
      }

      const nuevaHojaRuta = await this.hojaRutaServicio.crearHojaRuta(
        {
          asunto: datos.asunto,
          idDocumento: nuevoDocumento.id,
          solicitante: datos.solicitante,
          origenHojaRuta:
            origenFile === OrigenUploadFile.NIDO_LONDRAS
              ? OrigenHojaRuta.EXTERNO_API
              : OrigenHojaRuta.EXTERNO_DIGITAL,
          idHojaRutaPadre: null,
          estaConParticipante: {
            idTipo: participanteSeleccionado.idTipo,
            idUsuario: usuarioAuditoria,
            nombrePersona: UtilService.armarNombreCompleto(usuario.persona),
            tipo: participanteSeleccionado.tipo,
            titulo: participanteSeleccionado.nombreTipo,
            fechaAsignacion: dayjs().toDate(),
            proveido: '-',
          },
          datosSolicitante: {
            ...datosParticipante,
            nombrePersona: UtilService.armarNombreCompleto(usuario.persona),
            genero: usuario.persona?.genero,
            fotoPerfil: usuario.persona?.fotoPerfil,
            solicitante: datos.solicitante,
          },
          idVentanillaOrigen: VENTANILLA_DIGITAL,
          datosOrigen: {
            origen:
              origenFile === OrigenUploadFile.NIDO_LONDRAS
                ? OrigenHojaRuta.EXTERNO_API
                : OrigenHojaRuta.EXTERNO_DIGITAL,
            tipoParticipante: ParamTipoParticipanteHR.VENTANILLA,
            idTipoParticipante: VENTANILLA_DIGITAL,
            nombre: ParamTipoParticipanteHR.VENTANILLA,
            titulo: 'Ventanilla Digital',
            idUsuario: usuarioAuditoria,
          },
        },
        {
          tipo: participanteSeleccionado.tipo,
          idTipo: participanteSeleccionado.idTipo,
          idUsuario: usuarioAuditoria,
          esInterino: participanteSeleccionado.esInterino,
        },
        undefined,
        usuarioAuditoria,
        transaction
      )

      const derivacionInicial =
        await this.derivacionServicio.crearDerivacionInicial(
          {
            proveido: '-',
            tiempoEstimadoAtencion: null,
            idHojaRuta: nuevaHojaRuta.id,
            idDocumentoPrincipal: nuevoDocumento.id,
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
          idDocumento: nuevoDocumento.id,
          idDerivacion: derivacionInicial.id,
        },
        usuarioAuditoria,
        transaction
      )

      await this.archivoAdjuntoServicio.procesarArchivosAdjuntos(
        archivosTemporalesParaMover,
        archivosParaEliminar,
        // LOS ARCHIVOS DEL NIDO TODAVÍA NO SE ENCUENTRAN FÍSICAMENTE EN EL SISTEMA
        origenFile !== OrigenUploadFile.NIDO_LONDRAS
      )

      return nuevaHojaRuta
    }

    return transaction
      ? await op(transaction)
      : await this.hojaRutaServicio.runTransaction(op)
  }

  async modificarSolicitud(
    idHojaRuta: string,
    datos: ModificarSolicitudCiudadanoDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    rolAuditoria: string
  ) {
    const { participanteSeleccionado } = this.obtenerParticipanteAuditoria(
      `para modificar su solicitud.`,
      participante
    )

    this.verificarDatosSolicitud(datos, usuarioAuditoria)

    const hojaRuta = await this.hojaRutaServicio.buscarHojaRutaPorId(idHojaRuta)

    if (!hojaRuta) {
      throw new PreconditionFailedException(
        'No se pudo encontrar la solicitud, por favor verifique los datos.'
      )
    }

    if (
      hojaRuta.idUsuarioOrigen !== usuarioAuditoria ||
      hojaRuta.estado !== EstadoHojaRuta.NUEVO ||
      hojaRuta.idCite
    ) {
      throw new PreconditionFailedException(
        'No se puede modificar la solicitud.'
      )
    }

    const documentoList =
      await this.hojaRutaServicio.buscarDocumentos(idHojaRuta)

    const documento = documentoList.pop()
    if (!documento) {
      throw new Error('No existen documentos')
    }

    let entidad: null | { nombre: string } = null
    if (datos.solicitante === ParamSolicitante.ENTIDAD_PUBLICA) {
      entidad = await this.obtenerEntidadPublicaPorUsuario(usuarioAuditoria)
    }

    const {
      valores,
      resumen,
      archivosTemporalesParaMover,
      archivosParaEliminar,
    } = await this.armarDocumentoExterno(
      {
        ...datos,
        clasificacion: CLASIFICIACION_DOCUMENTO_VENTANILLA_DIGITAL,
        nombreEntidadGobBo: entidad?.nombre,
        institucion: entidad ? entidad.nombre : datos.institucion,
      },
      OrigenUploadFile.VENTANILLA_DIGITAL,
      documento.plantillaDoc.datosPlantilla,
      documento.id,
      {
        idTipo: participanteSeleccionado.idTipo,
        tipo: participanteSeleccionado.tipo,
        nombreTipo: participanteSeleccionado.nombreTipo,
      },
      true,
      usuarioAuditoria,
      rolAuditoria
    )

    const op = async (transaction: EntityManager) => {
      await this.documentoServicio.modificarDocumento(
        documento.id,
        {
          valores: valores,
          resumen: resumen as ResumenJSON,
        },
        participanteSeleccionado.idTipo,
        usuarioAuditoria,
        transaction
      )

      const datosParticipante = {
        idTipoParticipante: participanteSeleccionado.idTipo,
        idUsuario: usuarioAuditoria,
        tipoParticipante: participanteSeleccionado.tipo,
        titulo:
          datos.solicitante === ParamSolicitante.ENTIDAD_PRIVADA
            ? datos.institucion || ''
            : datos.solicitante === ParamSolicitante.PERSONA_NATURAL
              ? 'Ciudadano'
              : participanteSeleccionado.nombreTipo,
        esInterino: participanteSeleccionado.esInterino,
      }

      await this.hojaRutaServicio.actualizarHojaRuta(
        idHojaRuta,
        {
          asunto: datos.asunto,
          datosSolicitante: {
            ...datosParticipante,
            nombrePersona: hojaRuta.datosSolicitante.nombrePersona,
            solicitante: datos.solicitante,
          },
          remitente:
            datos.solicitante === ParamSolicitante.PERSONA_NATURAL ||
            datos.solicitante === ParamSolicitante.USUARIO_INTERNO
              ? hojaRuta.datosSolicitante.nombrePersona
              : datos.institucion,
        },
        usuarioAuditoria,
        transaction
      )

      await this.archivoAdjuntoServicio.procesarArchivosAdjuntos(
        archivosTemporalesParaMover,
        archivosParaEliminar
      )

      return { id: idHojaRuta }
    }

    return await this.hojaRutaServicio.runTransaction(op)
  }

  async obtenerDetalle(
    idHojaRuta: string,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string
  ) {
    const hojaRuta = await this.hojaRutaServicio.obtenerDetallePorParticipante(
      idHojaRuta,
      {
        tipo: participante.tipo,
        ids: participante.datosParticipante.map((item) => item.idTipo),
      },
      usuarioAuditoria
    )

    if (!hojaRuta) throw new NotFoundException('Hoja de ruta no existe')

    // ORDENAMOS EL DOCUMENTO YA QUE SIEMPRE SE DEBE OBTENER EL PRIMERO DE UNA SOLICITUD
    const documentosOrdenados = hojaRuta.hojaRutaDocList.sort((a, b) =>
      a.id.localeCompare(b.id)
    )
    const documento = documentosOrdenados[0]?.documento
    if (!documento) throw new NotFoundException('Documento no existe')

    const plantillaDocumento = documento.plantillaDoc.datosPlantilla
    const compAdjunto = plantillaDocumento.componentes.find((compPlant) => {
      return compPlant.componente.etiqueta === EtiquetaComponente.archivoAdjunto
    })

    let valorAdjuntos: ValorArchivoAdjunto = {
      archivos: [],
    }
    if (compAdjunto) {
      valorAdjuntos = documento.datos.find(
        (dato) =>
          dato.clave ===
          `${compAdjunto.componente.etiqueta}_${compAdjunto.posicion}`
      )?.valor.valor as ValorArchivoAdjunto
    }

    const compDerivacionAutomatica = plantillaDocumento.componentes.find(
      (compPlant) => {
        return (
          compPlant.componente.etiqueta ===
          EtiquetaComponente.derivacionAutomatica
        )
      }
    )

    let derivacionVentanillaDigital: ValorDerivacionAutomatica | null = null
    if (compDerivacionAutomatica) {
      derivacionVentanillaDigital = documento.datos.find(
        (item) =>
          item.clave ===
          `${compDerivacionAutomatica.componente.etiqueta}_${compDerivacionAutomatica.posicion}`
      )?.valor.valor as ValorDerivacionAutomatica
    }

    let respuestaSolicitud: RespuestaCiudadanoType[] | undefined = undefined
    if (
      !(
        hojaRuta.estado === EstadoHojaRuta.NUEVO ||
        hojaRuta.estado === EstadoHojaRuta.CREADO ||
        hojaRuta.estado === EstadoHojaRuta.ANULADO
      )
    ) {
      respuestaSolicitud =
        await this.respuestaCiudadanoServicio.obtenerRespuestaSolicitud(
          idHojaRuta
        )
    }

    const valorDerivacionAutomatica =
      derivacionVentanillaDigital && derivacionVentanillaDigital.derivarA
        ? derivacionVentanillaDigital.derivarA[0]
        : null

    const resultado: DetalleSolicitudDto = {
      citeHojaRuta: hojaRuta.cite?.cite,
      citeDocumento: documento.cite?.cite,
      asunto: documento.resumen.asunto as string,
      solicitante: documento.resumen.solicitante as ParamSolicitante,
      observaciones: documento.resumen.observaciones as string,
      remitente: documento.resumen.remitente as string,
      cargo: documento.resumen.cargo as string,
      derivacion: valorDerivacionAutomatica
        ? {
            idTipo: valorDerivacionAutomatica.destinatario.idTipo,
            tipo: TipoPermisosDerivacionEnum[
              valorDerivacionAutomatica.destinatario.tipo
            ],
            nombre:
              valorDerivacionAutomatica.destinatario.tipo ===
              ParamTipoParticipanteHR.CARGO
                ? valorDerivacionAutomatica.destinatario.titulo
                : valorDerivacionAutomatica.destinatario.nombre,
            idUsuario: valorDerivacionAutomatica.destinatario.idUsuario,
          }
        : undefined,
      citeReferencial: documento.resumen.citeReferencial as string,
      correo: documento.resumen.correo as string,
      institucion: documento.resumen.institucion as string,
      archivoPrincipal: documento.archivoGenerado
        ? {
            nombre: `Archivo principal`,
            url: `${FileService.getUrlCompleta(documento.archivoGenerado?.nombreFisico, 'archivo')}`,
          }
        : {
            nombre: `Archivo principal`,
            url: new URL(
              `documentos/${encodeURIComponent(documento.id)}/pdf-temporal`,
              process.env.URL_BACKEND
            ).toString(),
          },
      adjuntos: valorAdjuntos.archivos.map((arch) => {
        return {
          ...arch,
          url: `${FileService.getUrlCompleta(arch.nombreUUID, 'adjunto')}`,
        }
      }),
      respuestaSolicitud: respuestaSolicitud,
      estado: hojaRuta.estado as EstadoHojaRuta,
    }

    return resultado
  }

  async enviarSolicitud(
    idHojaRuta: string,
    origenFile: OrigenUploadFile,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    accessToken: string,
    rolAuditoria: string | undefined,
    ignorarAprobacionCD?: boolean,
    transaction?: EntityManager
  ) {
    if (participante.datosParticipante.length > 1) {
      throw new PreconditionFailedException(
        `El usuario tiene más de 1 ${participante.tipo} activa`
      )
    }

    const { idTipoParticipante, nombreTipo } =
      this.obtenerParticipanteAuditoria(
        'para enviar la solicitud.',
        participante
      )

    let documento = new Documento()

    // VALIDACIONES
    const vDigital =
      await this.ventanillaServicio.obtenerVentanillaDigital(transaction)

    if (!vDigital || vDigital.estado !== VentanillaEstado.ACTIVO) {
      throw new PreconditionFailedException(
        Messages.VENTANILLA_DIGITAL_INACTIVE
      )
    }

    const hojaRuta = await this.hojaRutaServicio.obtenerDetallePorParticipante(
      idHojaRuta,
      {
        tipo: participante.tipo,
        ids: [idTipoParticipante],
      },
      usuarioAuditoria,
      transaction
    )

    if (!hojaRuta) {
      throw new NotFoundException(
        'No se pudo encontrar la hoja de ruta o no existe'
      )
    }

    if (
      hojaRuta.estado !== EstadoHojaRuta.CREADO &&
      hojaRuta.estado !== EstadoHojaRuta.NUEVO
    ) {
      throw new PreconditionFailedException(
        'Su solicitud ya ha sido enviada y esta siendo atendida por la entidad.'
      )
    }

    // ORDENAMOS EL DOCUMENTO YA QUE SIEMPRE SE DEBE OBTENER EL PRIMERO DE UNA SOLICITUD
    const documentosOrdenados = hojaRuta.hojaRutaDocList.sort((a, b) =>
      a.id.localeCompare(b.id)
    )
    documento = documentosOrdenados[0].documento
    if (!documento) {
      throw new NotFoundException('Documento no existe')
    }

    const derivacionAutomatica = await this.valorDerivacionAutomaticaCiudadano(
      documento.id,
      documento.datos,
      documento.plantillaDoc.datosPlantilla,
      transaction
    )

    if (!derivacionAutomatica.destinatario) {
      throw new PreconditionFailedException(
        'Por el momento la entidad no está recibiendo nuevas solicitudes, inténtelo más tarde.'
      )
    }

    const op = async (transaction: EntityManager) => {
      let citeHojaRuta: string
      let idCiteHojaRuta: string
      if (hojaRuta.cite?.cite) {
        citeHojaRuta = hojaRuta.cite.cite
      } else {
        const { nuevoCite, idCite } =
          await this.gestorCiteServicio.generarCiteHojaRuta(
            idHojaRuta,
            {
              idRegional: undefined,
              origen:
                origenFile === OrigenUploadFile.NIDO_LONDRAS
                  ? OrigenCite.EXTERNO_API
                  : OrigenCite.EXTERNO_DIGITAL,
              copia: false,
            },
            usuarioAuditoria,
            transaction
          )
        citeHojaRuta = nuevoCite
        idCiteHojaRuta = idCite.id

        const datosActualizar: ActualizarHojaRutaDto = {
          estado: EstadoHojaRuta.CREADO,
          idCite: idCiteHojaRuta,
        }

        // ACTUALIZAMOS LA HOJA DE RUTA
        await this.hojaRutaServicio.actualizarHojaRuta(
          idHojaRuta,
          datosActualizar,
          usuarioAuditoria,
          transaction
        )
      }

      let nombreArchivoPrincipal: string | undefined

      if (!documento.cite) {
        const cicloDocumento = documento.revisionDoc?.cicloActual || 1

        // GENERAMOS EL PDF DEL ARCHIVO CON LOS DATOS FINALES ACTUALIZADOS
        nombreArchivoPrincipal = await this.actualizarDocumentoConCite(
          {
            id: documento.id,
            plantilla: documento.plantillaDoc.datosPlantilla,
            resumen: documento.resumen,
            nroCiclo: cicloDocumento,
          },
          origenFile,
          usuarioAuditoria,
          citeHojaRuta,
          EstadoDocumento.REVISADO,
          {
            idTipo: idTipoParticipante,
            tipo: participante.tipo,
            nombreTipo,
          },
          undefined,
          derivacionAutomatica,
          rolAuditoria,
          transaction
        )

        // FLUJO DE DOCUMENTO POR EL PROPIETARIO
        await this.generarFlujoDocumentoVentanillaDigital(
          {
            idDocumento: documento.id,
            nroCiclo: cicloDocumento,
            validezLegal: documento.plantillaDoc.datosPlantilla.validezLegal,
            datos: documento.datos,
            datosPlantilla: documento.plantillaDoc.datosPlantilla,
          },
          usuarioAuditoria,
          transaction
        )
      }

      try {
        if (ignorarAprobacionCD) {
          await this.derivarSolicitudCiudadano(documento.id, transaction)
          return {
            finalizado: true,
            link: null,
            mensaje: `El documento ${documento.id} ha sido derivado sin haber sido aprobado con CIUDADANÏA DIGITAL`,
          }
        }

        if (!ignorarAprobacionCD && UtilService.modoPruebaActivado()) {
          await this.derivarSolicitudCiudadano(documento.id, transaction)
          return {
            finalizado: true,
            link: null,
            mensaje: `El documento ${documento.id} ha sido derivado sin haber sido aprobado con CIUDADANÏA DIGITAL (DEMO habilitado)`,
          }
        }

        // Aprobar documento con Ciudadanía
        const documentoActualizado = await this.documentoServicio.obtenerPorId(
          documento.id,
          transaction
        )
        if (documentoActualizado?.archivoGenerado?.id) {
          const respuestaAprobaciones =
            await this.aprobacionDocumentoService.aprobarMultiplesDocumentos(
              [documento.id],
              usuarioAuditoria,
              accessToken,
              true,
              transaction
            )

          if (!respuestaAprobaciones.link) {
            nombreArchivoPrincipal = undefined
            throw new PreconditionFailedException(
              'No se pudo obtener el enlace de redirección de aprobaciones'
            )
          }

          return {
            link: respuestaAprobaciones.link,
          }
        }
      } catch (err) {
        if (nombreArchivoPrincipal) {
          await FileService.removeFile(
            path.resolve(STORAGE_NFS_PATH_DOCUMENTOS, nombreArchivoPrincipal)
          )
        }
        throw err
      }

      throw new PreconditionFailedException(
        'El Documento principal no existe o no cumple las condiciones para su aprobación'
      )
    }

    return transaction
      ? await op(transaction)
      : await this.hojaRutaServicio.runTransaction(op)
  }

  /**
   * Función para derivar la solicitud del ciudadano una vez que el documento se haya aprobado
   * @param idDocumento
   * @param transaction
   */
  async derivarSolicitudCiudadano(
    idDocumento: string,
    transaction: EntityManager
  ) {
    const derivacionesPermitidas =
      await this.permisosConfiguracionesService.opcionesParaVentanillaDigital(
        transaction
      )

    if (!derivacionesPermitidas || derivacionesPermitidas.length === 0) {
      throw new PreconditionFailedException(
        'De momento la entidad no acepta solicitudes.'
      )
    }

    const documento =
      await this.documentoServicio.obtenerDocumentoParaGenerarPDF(
        idDocumento,
        transaction
      )

    if (!documento) {
      throw new NotFoundException('Documento no existe')
    }

    const derivacionAutomatica = await this.valorDerivacionAutomaticaCiudadano(
      idDocumento,
      documento.datos,
      documento.plantillaDoc.datosPlantilla,
      transaction
    )

    const { idTipoParticipante, tipoParticipante } =
      documento.hojaRutaDoc.hojaRuta.datosSolicitante
    if (!idTipoParticipante || !tipoParticipante) {
      throw new PreconditionFailedException(
        'No se pudo encontrar los datos del solicitante para derivar la misma.'
      )
    }

    await this.derivacionServicio.derivarHojaRuta(
      [
        {
          destinatario: {
            idTipo: derivacionAutomatica.destinatario.idTipo,
            tipo: ParamTipoParticipanteHR[
              derivacionAutomatica.destinatario.tipo
            ],
            idUsuario: derivacionAutomatica.destinatario.idUsuario,
            nombre: derivacionAutomatica.destinatario.nombre,
            titulo: derivacionAutomatica.destinatario.titulo,
            cargoInterino: derivacionAutomatica.destinatario.cargoInterino,
          },
          idDocumentoPrincipal: documento.id,
          proveido: ProveidosFijos.VENTANILLA_DIGITAL,
          plazoAtencion: null,
          tipoDerivacion: TipoDerivacion.ORIGINAL,
          idUsuarioAtencion:
            derivacionAutomatica.destinatario.tipo ===
            ParamTipoParticipanteHR.CARGO
              ? derivacionAutomatica.destinatario.idUsuario
              : null,
        },
      ],
      documento.hojaRutaDoc.idHojaRuta,
      {
        tipo:
          documento.resumen.solicitante === ParamSolicitante.ENTIDAD_PUBLICA
            ? ParamTipoParticipanteHR.ENTIDAD
            : ParamTipoParticipanteHR.USUARIO,
        datosParticipante: [
          {
            tipo: tipoParticipante,
            idTipo: idTipoParticipante,
            nombreTipo: documento.hojaRutaDoc.hojaRuta.datosSolicitante.titulo,
          },
        ],
      },
      undefined, // realizarAccionComo
      OrigenCite.EXTERNO_DIGITAL,
      documento.idUsuarioPropietario,
      transaction
    )
  }

  /**
   * Permite crear el PDF del documento con los datos finales de un documento de ventanilla (digital o fisica)
   * @param documento Documento a actualizar
   * @param origenFile Origen del cual se estan enviando los archivos adjuntos que contiene
   * @param usuarioAuditoria Usuario que realiza la acción
   * @param citeHojaRuta Cite de la hoja de ruta con la que se actualizara el documento
   * @param estadoDocumento Estado del documento al que se va a actualizar
   * @param participante Participante que realiza la acción
   * @param idRegional Id de la regional en la que se va a generar el cite
   * @param derivacionAutomatica Componente de derivación automática
   * @param rolAuditoria Rol del usuario que realiza la acción
   * @param transaction
   */
  async actualizarDocumentoConCite(
    documento: {
      id: string
      plantilla: DatosPlantillaDocumentoDto
      resumen: ResumenJSON
      nroCiclo: number
    },
    origenFile: OrigenUploadFile,
    usuarioAuditoria: string,
    citeHojaRuta: string,
    estadoDocumento: EstadoDocumento,
    participante: {
      idTipo: string
      tipo: ParamTipoParticipanteHR
      nombreTipo: string
    },
    idRegional: string | undefined,
    derivacionAutomatica: DestinatarioDerivacionItem | undefined,
    rolAuditoria: string | undefined,
    transaction: EntityManager
  ) {
    const { nuevoCite, idCite, codigo, fecha } =
      await this.gestorCiteServicio.generarCiteDocumento(
        documento.id,
        {
          siglaPlantilla: documento.plantilla.sigla,
          idOrganismo: undefined,
          idRegional: idRegional,
        },
        usuarioAuditoria,
        transaction
      )

    const archivosAdjuntosDocumentos =
      await this.obtenerArchivosAdjuntosDocumento(documento.id, transaction)

    const datosResumenDocumento = {
      asunto: documento.resumen.asunto,
      solicitante: documento.resumen.solicitante as ParamSolicitante,
      observaciones: documento.resumen.observaciones,
      remitente: documento.resumen.remitente,
      tipoPersona: documento.resumen.solicitante,
      citeReferencial: documento.resumen.citeReferencial,
      cargo: documento.resumen.cargo,
      correo: documento.resumen.correo,
      institucion: documento.resumen.institucion,
      archivos: archivosAdjuntosDocumentos?.map((arch) => {
        return {
          uuid: arch.nombreUUID,
          nombre: arch.nombreOriginal,
        }
      }),
      compCite: {
        hojaRuta: citeHojaRuta,
        cite: nuevoCite,
        codigo: codigo,
        fecha: `${fecha}`,
      },
      ...(derivacionAutomatica
        ? {
            derivacion: {
              idTipo: derivacionAutomatica.destinatario.idTipo,
              tipo: UtilService.obtenerTipoParticipante(
                derivacionAutomatica.destinatario.tipo
              ),
              idUsuario: derivacionAutomatica.destinatario.idUsuario,
              cargoInterino: derivacionAutomatica.destinatario.cargoInterino,
            },
          }
        : {}),
      clasificacion: CLASIFICIACION_DOCUMENTO_VENTANILLA_DIGITAL,
    }

    const { valores, resumen } = await this.armarDocumentoExterno(
      datosResumenDocumento,
      origenFile,
      documento.plantilla,
      documento.id,
      participante,
      true,
      usuarioAuditoria,
      rolAuditoria,
      transaction
    )

    await this.documentoServicio.modificarDocumento(
      documento.id,
      {
        idCite: idCite,
        valores: valores,
        estado: estadoDocumento,
        resumen: resumen as ResumenJSON,
      },
      participante.idTipo,
      usuarioAuditoria,
      transaction
    )

    // GENERAMOS EL PDF DEL DOCUMENTO
    return await this.componentesDocumentoServicio.generarDocumentoPlantilla(
      {
        idDocumento: documento.id,
        valores: valores,
        plantilla: documento.plantilla,
        documentoTieneCite: true,
      },
      false,
      usuarioAuditoria,
      transaction
    )
  }

  async resultadoEnviarSolicitud(
    idHojaRuta: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const hojaRuta = await this.hojaRutaServicio.buscarHojaRutaPorId(
      idHojaRuta,
      transaction
    )

    if (!hojaRuta) {
      throw new NotFoundException(Messages.HOJA_RUTA_NOT_FOUND)
    }

    if (hojaRuta.usuarioCreacion !== usuarioAuditoria) {
      throw new PreconditionFailedException(
        'Esta solicitud no ha sido registrada por el usuario actual'
      )
    }

    return {
      citeHojaRuta: hojaRuta.cite.cite,
      asunto: hojaRuta.asunto,
    }
  }

  async eliminarSolicitud(
    idHojaRuta: string,
    realizarAccionComo: RealizarAccionComo | undefined,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string
  ) {
    const { idTipoParticipante } = this.obtenerParticipanteAuditoria(
      'para eliminar su solicitud.',
      participante,
      realizarAccionComo
    )

    const solicitudesAnuladas =
      await this.hojaRutaServicio.obtenerTotalHojasRutaAnuladasPorFecha(
        dayjs().toDate(),
        usuarioAuditoria
      )

    if (solicitudesAnuladas >= CANTIDAD_SOLICITUDES_ANULADAS_POR_DIA) {
      throw new PreconditionFailedException(
        Messages.HOJA_RUTA_LIMIT_ELIMINACION
      )
    }

    const hojaRuta = await this.hojaRutaServicio.obtenerDetallePorParticipante(
      idHojaRuta,
      {
        tipo: participante.tipo,
        ids: [idTipoParticipante],
      },
      usuarioAuditoria
    )

    if (!hojaRuta) {
      throw new NotFoundException(Messages.HOJA_RUTA_NOT_FOUND)
    }

    const op = async (transaction: EntityManager) => {
      if (hojaRuta.estado === EstadoHojaRuta.NUEVO && !hojaRuta.idCite) {
        await this.hojaRutaServicio.eliminarHojaRuta(
          idHojaRuta,
          participante,
          realizarAccionComo,
          usuarioAuditoria,
          transaction
        )
      } else {
        await this.hojaRutaServicio.anularHojaRuta(
          idHojaRuta,
          realizarAccionComo,
          participante,
          usuarioAuditoria,
          transaction
        )
      }

      return idHojaRuta
    }

    return await this.hojaRutaServicio.runTransaction(op)
  }

  async armarDocumentoExterno(
    datos: ArmarDocumentoExternoDto,
    origenFile: OrigenUploadFile,
    plantilla: DatosPlantillaDocumentoDto,
    idDocumento: string | undefined,
    participante: {
      idTipo: string
      tipo: ParamTipoParticipanteHR
      nombreTipo: string
    },
    adjuntoRequerido: boolean,
    usuarioAuditoria: string,
    idRolAuditoria: string | undefined,
    transaction?: EntityManager
  ) {
    const valorCite = this.armarCite(datos.compCite)

    const valorDetalleHTML = await this.armarContenidoHTML(datos)

    const valorFlujoAprobInvisible = await this.armarFlujoAprobacionInvisible(
      participante,
      usuarioAuditoria,
      transaction
    )

    const archivosTemporalesParaMover: ProcesarArchivoType[] = []
    const archivosParaEliminar: ProcesarArchivoType[] = []

    const valorDerivacionAuto: ValorDerivacionAutomatica = datos.derivacion
      ? await this.armarDerivacionAutomatica(
          {
            idTipo: datos.derivacion.idTipo,
            tipo: datos.derivacion.tipo,
            idUsuario: datos.derivacion.idUsuario,
            cargoInterino:
              datos.derivacion.tipo === TipoPermisosDerivacionEnum.CARGO
                ? datos.derivacion.cargoInterino
                : undefined,
          },
          idDocumento,
          transaction
        )
      : {
          derivacionAutomatica: false,
          derivarA: [],
        }

    const valorClasificacion =
      await this.clasificacionServicio.armarClasificacionDocumento(
        datos.clasificacion,
        transaction
      )

    const valores: DatoDto[] = []
    for (const comp of plantilla.componentes) {
      if (comp.componente.etiqueta === EtiquetaComponente.cite) {
        valores.push({
          etiqueta: comp.componente.etiqueta,
          valor: { tipo: 'object', valor: valorCite },
        })
        continue
      }
      if (comp.componente.etiqueta === EtiquetaComponente.asunto) {
        valores.push({
          etiqueta: comp.componente.etiqueta,
          valor: { tipo: 'string', valor: datos.asunto },
        })
        continue
      }
      if (comp.componente.etiqueta === EtiquetaComponente.clasificacion) {
        valores.push({
          etiqueta: comp.componente.etiqueta,
          valor: {
            tipo: 'object',
            valor: valorClasificacion,
          },
        })
        continue
      }
      if (comp.componente.etiqueta === EtiquetaComponente.contenidoHTML) {
        //sanitizar html
        const valorSanitizado = sanitizarTexto(valorDetalleHTML)
        valores.push({
          etiqueta: comp.componente.etiqueta,
          valor: { tipo: 'string', valor: valorSanitizado },
        })
        continue
      }
      if (comp.componente.etiqueta === EtiquetaComponente.archivoAdjunto) {
        const { valorArchivoAdjunto, archivosNuevos, archivosEliminar } =
          await this.archivoAdjuntoServicio.armarValorArchivoAdjunto(
            idDocumento || null,
            {
              archivos: datos.archivos.map((arch) => ({
                id: '-',
                nombreUUID: arch.uuid,
                nombreOriginal: arch.nombre,
                uploaded: true,
                tamanioBytes: 0,
                tipo: UploadExtension.PDF,
              })),
            },
            origenFile,
            comp.config as ConfigArchivoAdjunto,
            adjuntoRequerido,
            idRolAuditoria,
            transaction
          )
        if (origenFile !== OrigenUploadFile.NIDO_LONDRAS) {
          // SOLO EXISTEN EN EL STORAGE TEMPORAL LOS ARCHIVOS QUE NO VIENEN DEL NIDO
          archivosTemporalesParaMover.push(...archivosNuevos)
          // NO SE PUEDEN ELIMINAR ARCHIVOS QUE VIENEN DEL NIDO
          archivosParaEliminar.push(...archivosEliminar)
        }
        valores.push({
          etiqueta: comp.componente.etiqueta,
          valor: {
            tipo: 'object',
            valor: valorArchivoAdjunto,
          },
        })
        continue
      }
      if (
        comp.componente.etiqueta === EtiquetaComponente.flujoAprobacionInvisible
      ) {
        valores.push({
          etiqueta: comp.componente.etiqueta,
          valor: {
            tipo: 'object',
            valor: valorFlujoAprobInvisible,
          },
        })
        continue
      }
      if (
        comp.componente.etiqueta === EtiquetaComponente.derivacionAutomatica
      ) {
        valores.push({
          etiqueta: comp.componente.etiqueta,
          valor: {
            tipo: 'object',
            valor: valorDerivacionAuto,
          },
        })
        continue
      }

      valores.push({
        etiqueta: comp.componente.etiqueta,
        valor: { tipo: 'string', valor: '' },
      })
    }

    const resumen: ResumenJSON = {
      solicitante: (datos.solicitante as ParamSolicitante) || '',
      observaciones: datos.observaciones || '',
      asunto: datos.asunto,
      clasificacion: CLASIFICIACION_DOCUMENTO_VENTANILLA_DIGITAL,
      correo: datos.correo || '',
      remitente: datos.remitente || '',

      ...(datos.compCite && {
        compCite: datos.compCite,
      }),

      ...(datos.solicitante === ParamSolicitante.ENTIDAD_PUBLICA ||
      datos.solicitante === ParamSolicitante.ENTIDAD_PRIVADA
        ? {
            tipoInstitucion: datos.tipoInstitucion || '',
            institucion: datos.institucion || '',
            cargo: datos.cargo || '',
            citeReferencial: datos.citeReferencial || '',
            idGobBo:
              datos.solicitante === ParamSolicitante.ENTIDAD_PUBLICA
                ? datos.idGobBo || ''
                : undefined,
          }
        : {}),
    }

    return {
      valores,
      resumen,
      archivosTemporalesParaMover,
      archivosParaEliminar,
      plantilla,
    }
  }

  private async generarFlujoDocumentoVentanillaDigital(
    documento: {
      idDocumento: string
      nroCiclo: number
      validezLegal: ParamValidezLegal
      datosPlantilla: DatosPlantillaDocumentoDto
      datos: { clave: string; valor: DatoJSON }[]
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const { participantePropietarioDe } =
      await this.generarFlujoDocumentoExterno(
        documento,
        usuarioAuditoria,
        transaction
      )

    if (!participantePropietarioDe) {
      throw new PreconditionFailedException(
        'No se pudo encontrar al propietario del documento'
      )
    }

    // Guardamos al participante propietario para firmar el documento PRINCIPAL
    await this.aprobacionFirmaServicio.crearAprobacionesFirma(
      [participantePropietarioDe.id],
      documento.validezLegal,
      documento.idDocumento,
      usuarioAuditoria,
      transaction
    )

    // Registro de documentos adjuntos ciudadano
    const compArchivoAdjuntoPlantilla =
      documento.datosPlantilla.componentes.find(
        (item) => item.componente.etiqueta === EtiquetaComponente.archivoAdjunto
      )

    const compArchivoAdjunto = documento.datos.find(
      (item) =>
        item.clave ===
        `${compArchivoAdjuntoPlantilla?.componente.etiqueta}_${compArchivoAdjuntoPlantilla?.posicion}`
    )
    const valorCompArchivoAdjunto: ValorArchivoAdjunto = compArchivoAdjunto
      ?.valor?.valor as ValorArchivoAdjunto

    if (valorCompArchivoAdjunto.archivos.length > 0) {
      const idsArchivosAdjuntos =
        await this.documentoServicio.guardarArchivosAdjuntos(
          valorCompArchivoAdjunto.archivos,
          documento.idDocumento,
          usuarioAuditoria,
          transaction
        )

      await this.aprobacionFirmaServicio.crearAprobacionesFirmaArchivosAdjuntos(
        participantePropietarioDe.id,
        documento.validezLegal,
        idsArchivosAdjuntos,
        usuarioAuditoria,
        transaction
      )
    }
  }

  async generarFlujoDocumentoExterno(
    documento: { idDocumento: string; nroCiclo: number },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const participantes: ParticipanteDoc[] =
      await this.documentoServicio.listarParticipantesActivosPorDocumento(
        documento.idDocumento,
        documento.nroCiclo,
        transaction
      )

    const participantePropietario = participantes.find(
      (participante) =>
        participante.tipoParticipacion === ParamTipoParticipacionDoc.PROPIETARIO
    )

    if (!participantePropietario) {
      throw new PreconditionFailedException(
        'No se encontró el participante propietario'
      )
    }

    // CREAMOS LA REVISIÓN DEL USUARIO PROPIETARIO
    const cicloActual = 1
    const { idRevisionDoc } = await this.revisionDocServicio.crearRevision(
      {
        ordenParticipacion: participantePropietario.ordenParticipacion,
        nroCiclo: cicloActual,
        idParticipanteDoc: participantePropietario.id,
        idRevisionDoc: undefined,
        idDocumento: documento.idDocumento,
      },
      usuarioAuditoria,
      transaction
    )

    const participantePropietarioDe = participantes.find(
      (participante) =>
        participante.tipoParticipacion === ParamTipoParticipacionDoc.DE &&
        participante.idUsuario === participantePropietario.idUsuario
    )

    if (participantePropietarioDe) {
      // CREAMOS LA REVISIÓN DEL USUARIO DE (PROPIETARIO)
      await this.revisionDocServicio.crearRevision(
        {
          ordenParticipacion: participantePropietarioDe.ordenParticipacion,
          nroCiclo: cicloActual,
          idParticipanteDoc: participantePropietarioDe.id,
          idRevisionDoc: idRevisionDoc,
          idDocumento: documento.idDocumento,
        },
        usuarioAuditoria,
        transaction
      )
    }

    const revisiones =
      await this.revisionDocServicio.listarRevisionesPorDocumento(
        documento.idDocumento,
        cicloActual,
        transaction
      )

    const revisionesPendientesUsuarioPropietario = revisiones.filter(
      (revision) =>
        revision.participanteDoc.idUsuario ===
          participantePropietario.idUsuario &&
        revision.participanteDoc.idCargo === null
    )

    for (const revision of revisionesPendientesUsuarioPropietario) {
      if (revision.estado === EstadoRevision.PENDIENTE) {
        // APROBAR REVISION
        await this.revisionDocServicio.marcarVistoBueno(
          revision.id,
          usuarioAuditoria,
          transaction
        )
      }
    }

    return { participantePropietarioDe, participantePropietario }
  }

  private async obtenerEntidadPublicaPorUsuario(
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosUsuario = await this.usuarioServicio.buscarUsuarioPorId(
      usuarioAuditoria,
      transaction
    )

    if (!datosUsuario) {
      throw new PreconditionFailedException('Usuario no existe')
    }

    let entidad: null | { nombre: string } = null
    const entidadUsuario =
      await this.ciudadanoEntidadServicio.buscarPorNroDocumento(
        datosUsuario.persona.nroDocumento,
        transaction
      )

    if (!entidadUsuario) {
      throw new PreconditionFailedException('Usuario con entidad no existe')
    }

    entidad = {
      nombre: entidadUsuario.entidad.nombre,
    }

    return entidad
  }

  private async obtenerEntidadPublicaPorIdGobBo(
    idEntidadGobBo: string,
    transaction?: EntityManager
  ) {
    const entidadGobBo = await this.entidadServicio.buscarEntidadEnLocal(
      idEntidadGobBo,
      transaction
    )

    if (!entidadGobBo) {
      throw new PreconditionFailedException(Messages.ENTIDAD_NOT_FOUND)
    }

    return {
      nombre: entidadGobBo.nombre,
    }
  }

  private armarCite(compCite?: ValorCite) {
    let valorComponente: ValorCite
    if (compCite) {
      valorComponente = {
        hojaRuta: compCite.hojaRuta ?? VALOR_CITE_HOJA_RUTA,
        cite: compCite.cite ?? VALOR_CITE_DOCUMENTO,
        fecha: compCite.fecha ?? VALOR_FECHA,
        codigo: compCite.codigo ?? VALOR_CODIGO,
      }
    } else {
      valorComponente = {
        hojaRuta: VALOR_CITE_HOJA_RUTA,
        cite: VALOR_CITE_DOCUMENTO,
        fecha: VALOR_FECHA,
        codigo: VALOR_CODIGO,
      }
    }
    return valorComponente
  }

  private async armarContenidoHTML(solicitudDto: {
    observaciones?: string
    remitente?: string
    cargo?: string
    citeReferencial?: string
    correo?: string
    institucion?: string
    nombreEntidadGobBo?: string
  }) {
    const buscarTemplate = await FileService.readFile(
      path.resolve(EJS_TEMPLATES_PATH, 'solicitud-ciudadano.ejs'),
      'utf8'
    )
    const datosTemplate = {
      institucion: solicitudDto.nombreEntidadGobBo || solicitudDto.institucion,
      observaciones: solicitudDto.observaciones,
      remitente: solicitudDto.remitente,
      cargo: solicitudDto.cargo,
      citeReferencial: solicitudDto.citeReferencial,
      correo: solicitudDto.correo,
    }
    const valorComponente = await ejs.render(buscarTemplate, datosTemplate)
    return valorComponente
  }

  private async armarFlujoAprobacionInvisible(
    participante: {
      idTipo: string
      tipo: ParamTipoParticipanteHR
      nombreTipo: string // nombre ventanilla
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosUsuario = await this.usuarioExtendidoServicio.obtenerInfoPersona(
      usuarioAuditoria,
      transaction
    )
    if (!datosUsuario) {
      throw new NotFoundException(Messages.USER_NOT_FOUND)
    }
    const nombreCompleto = UtilService.armarNombreCompleto(datosUsuario.persona)
    const valorComponente: ValorFlujoAprobacionInvisible = {
      de: [
        {
          idTipo: participante.idTipo,
          tipo: participante.tipo,
          idUsuario: usuarioAuditoria,
          nombre: nombreCompleto,
          titulo:
            participante.tipo === ParamTipoParticipanteHR.USUARIO
              ? 'Ciudadano'
              : participante.nombreTipo,
          cargoInterino: false,
        },
      ],
    }
    return valorComponente
  }

  private async armarDerivacionAutomatica(
    derivacion: {
      idTipo: string
      tipo: TipoPermisosDerivacionEnum
      idUsuario: string | null
      cargoInterino?: boolean
    },
    idDocumento: string | undefined,
    transaction?: EntityManager
  ) {
    const derivacionesPermitidas =
      await this.permisosConfiguracionesService.opcionesParaVentanillaDigital(
        transaction
      )

    const derivacionVerificada = derivacionesPermitidas.find(
      (item) =>
        item.tipo === derivacion.tipo && item.idTipo === derivacion.idTipo
    )

    if (!derivacionVerificada) {
      let mensaje: string
      switch (derivacion.tipo) {
        case TipoPermisosDerivacionEnum.CARGO:
          mensaje =
            'El usuario que seleccionaste no se encuentra activo, por favor selecciona otro usuario disponible.'
          break
        case TipoPermisosDerivacionEnum.VENTANILLA:
          mensaje =
            'La ventanilla que seleccionaste fue inactivada, por favor selecciona otra ventanilla disponible.'
          break
        case TipoPermisosDerivacionEnum.GESTOR_CORRESPONDENCIA:
          mensaje =
            'El gestor que seleccionaste fue inactivado, por favor selecciona otro gestor disponible.'
          break
        default:
          mensaje = 'No tiene permisos para derivar a este usuario o entidad'
          break
      }
      throw new PreconditionFailedException(mensaje)
    }

    if (
      derivacionVerificada.tipo === TipoPermisosDerivacionEnum.CARGO &&
      derivacion.idUsuario !== derivacionVerificada.idUsuario
    ) {
      throw new PreconditionFailedException(
        'No tiene permisos para derivar a este usuario.'
      )
    }

    let nombreDestinatario = ''
    let tituloDestinatario = ''
    switch (derivacionVerificada.tipo) {
      case TipoPermisosDerivacionEnum.CARGO: {
        if (!derivacion.idUsuario)
          throw new PreconditionFailedException(
            'Debe seleccionar un usuario para la derivación.'
          )
        const usuario = await this.usuarioServicio.buscarUsuarioPorId(
          derivacion.idUsuario,
          transaction
        )
        if (!usuario) throw new NotFoundException('Usuario no encontrado')
        nombreDestinatario = UtilService.armarNombreCompleto(usuario.persona)
        tituloDestinatario = derivacionVerificada.nombre
        break
      }
      case TipoPermisosDerivacionEnum.VENTANILLA: {
        nombreDestinatario = derivacionVerificada.nombre
        tituloDestinatario = 'Ventanilla'
        break
      }
      case TipoPermisosDerivacionEnum.GESTOR_CORRESPONDENCIA: {
        nombreDestinatario = derivacionVerificada.nombre
        tituloDestinatario = 'Gestor de correspondencia'
      }
    }

    const valorComponente: ValorDerivacionAutomatica = {
      derivarA: [
        {
          destinatario: {
            idTipo: derivacionVerificada.idTipo,
            tipo: this.obtenerParamTipoParticipanteHR(
              derivacionVerificada.tipo
            ),
            nombre: nombreDestinatario,
            titulo: tituloDestinatario,
            idUsuario:
              derivacionVerificada.tipo === TipoPermisosDerivacionEnum.CARGO
                ? derivacion.idUsuario
                : null,
            cargoInterino: derivacion.cargoInterino,
          },
          proveido: ProveidosFijos.VENTANILLA_DIGITAL,
          idDocumentoPrincipal: idDocumento || '',
          tipoDerivacion: TipoDerivacion.ORIGINAL,
          idUsuarioAtencion:
            derivacion.tipo === TipoPermisosDerivacionEnum.CARGO
              ? derivacion.idUsuario
              : null,
        },
      ],
      derivacionAutomatica: true,
    }
    return valorComponente
  }

  private async obtenerArchivosAdjuntosDocumento(
    idDocumento: string,
    transaction: EntityManager
  ) {
    const datosDocumentos = await this.documentoServicio.obtenerDatosDocumento(
      idDocumento,
      transaction
    )

    const valorArchivosAdjuntosDocumento = datosDocumentos.filter(
      (item, index) =>
        item.clave === `${EtiquetaComponente.archivoAdjunto}_${index}`
    )

    return JSON.parse(
      JSON.stringify(valorArchivosAdjuntosDocumento[0].valor?.valor)
    )?.archivos
  }

  private obtenerParamTipoParticipanteHR(
    tipoDerivacion: TipoPermisosDerivacionEnum
  ) {
    return tipoDerivacion === TipoPermisosDerivacionEnum.CARGO
      ? ParamTipoParticipanteHR.CARGO
      : tipoDerivacion === TipoPermisosDerivacionEnum.VENTANILLA
        ? ParamTipoParticipanteHR.VENTANILLA
        : tipoDerivacion === TipoPermisosDerivacionEnum.GESTOR_CORRESPONDENCIA
          ? ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA
          : tipoDerivacion === TipoPermisosDerivacionEnum.UNIDAD
            ? ParamTipoParticipanteHR.UNIDAD
            : ParamTipoParticipanteHR.ENTIDAD
  }

  /**
   * Método que se encarga de validar los datos de la solicitud del ciudadano, si solo está configurado un permiso para la derivación se agrega ese valor por defecto.
   * @param idDocumento Identificador del documento
   * @param datosDocumento Datos del documento
   * @param datosPlantilla Datos de la plantilla
   * @param transaction
   * @private
   */
  private async valorDerivacionAutomaticaCiudadano(
    idDocumento: string,
    datosDocumento: Array<{ id: string; clave: string; valor: DatoJSON }>,
    datosPlantilla: DatosPlantillaDocumentoDto,
    transaction?: EntityManager
  ) {
    const compDerivacionAutomatica = datosPlantilla.componentes.find(
      (compPlant) => {
        return (
          compPlant.componente.etiqueta ===
          EtiquetaComponente.derivacionAutomatica
        )
      }
    )

    let derivacionAutomatica: DestinatarioDerivacionItem | null = null
    if (compDerivacionAutomatica) {
      const valorDerivacion: any = datosDocumento.find(
        (dato) =>
          dato.clave ===
          `${compDerivacionAutomatica.componente.etiqueta}_${compDerivacionAutomatica.posicion}`
      )?.valor.valor

      if (!valorDerivacion) {
        const derivacionesPermitidas =
          await this.permisosConfiguracionesService.opcionesParaVentanillaDigital(
            transaction
          )

        if (derivacionesPermitidas?.length === 0) {
          throw new PreconditionFailedException(
            'De momento la entidad no acepta solicitudes.'
          )
        }

        if (derivacionesPermitidas.length > 1) {
          throw new PreconditionFailedException(
            'Verificar la información de la solicitud, debe seleccionar un destino de derivación.'
          )
        }

        const tipoDerivacion = this.obtenerParamTipoParticipanteHR(
          derivacionesPermitidas[0].tipo
        )

        let nombreDestinatario = ''
        let tituloDestinatario = ''
        switch (tipoDerivacion) {
          case ParamTipoParticipanteHR.CARGO: {
            if (!derivacionesPermitidas[0].idUsuario)
              throw new PreconditionFailedException(
                'Debe seleccionar un usuario para la derivación.'
              )
            const usuario = await this.usuarioServicio.buscarUsuarioPorId(
              derivacionesPermitidas[0].idUsuario,
              transaction
            )
            if (!usuario) throw new NotFoundException('Usuario no encontrado')
            nombreDestinatario = UtilService.armarNombreCompleto(
              usuario.persona
            )
            tituloDestinatario = derivacionesPermitidas[0].nombre
            break
          }
          case ParamTipoParticipanteHR.VENTANILLA: {
            nombreDestinatario = derivacionesPermitidas[0].nombre
            tituloDestinatario = 'Ventanilla'
            break
          }
          case ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA: {
            nombreDestinatario = derivacionesPermitidas[0].nombre
            tituloDestinatario = 'Gestor de correspondencia'
          }
        }

        derivacionAutomatica = {
          destinatario: {
            idTipo: derivacionesPermitidas[0].idTipo,
            tipo: tipoDerivacion,
            idUsuario: derivacionesPermitidas[0].idUsuario || null,
            nombre: nombreDestinatario,
            titulo: tituloDestinatario,
          },
          idDocumentoPrincipal: idDocumento,
          proveido: ProveidosFijos.VENTANILLA_DIGITAL,
          tipoDerivacion: TipoDerivacion.ORIGINAL,
          idUsuarioAtencion:
            tipoDerivacion === ParamTipoParticipanteHR.CARGO
              ? derivacionesPermitidas[0].idUsuario
              : null,
        }
      } else {
        derivacionAutomatica = valorDerivacion
          ? {
              ...valorDerivacion.derivarA[0],
              idDocumentoPrincipal: idDocumento,
            }
          : null
      }
    }

    if (!derivacionAutomatica) {
      throw new PreconditionFailedException(
        'El destino de la derivación no existe o no cuenta con un estado valido.'
      )
    }

    return derivacionAutomatica
  }

  private verificarDatosSolicitud(
    datos: CrearSolicitudCiudadanoDto,
    usuarioAuditoria: string
  ) {
    if (
      datos.solicitante === ParamSolicitante.ENTIDAD_PUBLICA ||
      datos.solicitante === ParamSolicitante.ENTIDAD_PRIVADA
    ) {
      if (!datos.correo && usuarioAuditoria !== USUARIO_SISTEMA) {
        throw new PreconditionFailedException(
          'El correo electrónico es requerido'
        )
      }
      if (!datos.remitente) {
        throw new PreconditionFailedException('El remitente es requerido')
      }
      if (!datos.cargo) {
        throw new PreconditionFailedException('El cargo es requerido')
      }
      if (!datos.institucion) {
        throw new PreconditionFailedException('La institución es requerida')
      }
    }
  }

  async buscarSolicitudPorCite(cite: string, transaction?: EntityManager) {
    const hojaRuta = await this.hojaRutaServicio.buscarHojaRutaPorCite(
      cite,
      transaction
    )

    if (!hojaRuta) {
      throw new NotFoundException(Messages.HOJA_RUTA_NOT_FOUND)
    }

    return hojaRuta
  }

  async obtenerUltimaDerivacion(idHojaRuta: string) {
    return await this.derivacionServicio.obtenerUltimaDerivacion(idHojaRuta)
  }
}
