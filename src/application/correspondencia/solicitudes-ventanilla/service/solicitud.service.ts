import { BaseService } from '../../../../common/base'
import {
  HojaRutaService,
  ParticipanteHojaRutaService,
} from '../../hojas-ruta/service'
import { EntityManager } from 'typeorm'
import {
  DocumentoService,
  SolicitudExternaEntradaService,
} from '../../documentos/service'
import { DerivacionService } from '../../derivaciones/service'
import { SolicitudCiudadanoService } from '../../solicitudes-ciudadano/service'
import { ParticipanteAuditoria } from '../../../../common/dto/abstract-controller.dto'
import {
  Injectable,
  NotFoundException,
  PreconditionFailedException,
} from '@nestjs/common'
import {
  CrearSolicitudDto,
  TipoInstitucionEnum,
} from '../dto/crear-solicitud.dto'
import { EntidadService } from '../../../admin/entidades/service'
import { ArmarDocumentoExternoDto } from '../../solicitudes-ciudadano/dto'
import {
  CLASIFICIACION_DOCUMENTO_VENTANILLA_FISICA,
  ID_PLANTILLA_DOCUMENTO_EXTERNO_PRESENCIAL,
} from '../../../../common/constants'
import {
  ParamBandeja,
  ParamSolicitante,
  ParamTipoParticipanteHR,
  ParamValidezLegal,
} from '../../../../common/constants/parametro.enum'
import { GestorCiteService } from '../../gestor-cites/service'
import { OrigenCite } from '../../gestor-cites/constant'
import {
  ActualizarHojaRutaDto,
  FiltroHojasRutaDto,
  ReabrirHojaRutaDto,
} from '../../hojas-ruta/dto'
import {
  EstadoHojaRuta,
  OrigenHojaRuta,
  RealizarAccionComo,
} from '../../hojas-ruta/constant'
import {
  ActualizarSolicitudDto,
  CerrarSolicitudDto,
  DerivarHojaRutaDto,
  RespuestaSolicitudDto,
} from '../dto'
import { Messages } from '../../../../common/constants/response-messages'
import { DerivacionesHojaRutaDto } from '../../derivaciones/dto'
import { EtiquetaComponente } from '../../../componentes'
import { ValorArchivoAdjunto } from '../../../componentes/archivo-adjunto/types'
import dayjs from 'dayjs'
import { EstadoDocumento, ResumenJSON } from '../../documentos/constant'
import { PlantillaService } from '../../../admin/plantillas/service'
import { DatoJSON, EstadoPlantilla } from '../../../admin/plantillas/constant'
import { FileService } from '../../../../common/lib/file.service'
import { AprobacionFirmaService } from '../../aprobaciones-firmas/service'
import { UsuarioInternoService } from '../../../admin/usuarios-internos/service'
import { UtilService } from '../../../../common/lib/util.service'
import { TemplateEmailService } from '../../../../common/templates/templates-email.service'
import { ConfigService } from '@nestjs/config'
import { MensajeriaService } from '../../../../core/external-services/mensajeria/mensajeria.service'
import { DatosPlantillaDocumentoDto } from '../../documentos/dto'
import { VALOR_CODIGO } from '../../../componentes/cite/types'
import { configPorOrigen } from '../../../../common/constants/config-global'
import { ArchivoAdjuntoService } from '../../../componentes/archivo-adjunto/archivo-adjunto.service'
import { UsuarioEstado } from '../../../../core/usuario/entity/usuario.entity'
import { IdRolEnum } from '../../../../core/authorization/rol.enum'
import { RolEstado } from '../../../../core/authorization/entity/rol.entity'
import { TipoDerivacion } from '../../derivaciones/dto/derivar-hoja-ruta.dto'
import { EstadoDerivacion } from '../../derivaciones/constant'
import { HojaRuta } from '../../hojas-ruta/entity'
import { DatosArchivarHojaRutaDto } from '../../bandeja-hojas-ruta/dto'
import { v4 as uuid } from 'uuid'
import { ParticipanteHojaRutaJSON } from '../../hojas-ruta/types'
import { OrigenUploadFile } from '../../../storage/dto/subir-archivos.dto'

@Injectable()
export class SolicitudService extends BaseService {
  constructor(
    private hojaRutaServicio: HojaRutaService,
    private documentoServicio: DocumentoService,
    private derivacionServicio: DerivacionService,
    private solicitudCiudadanoServicio: SolicitudCiudadanoService,
    private entidadServicio: EntidadService,
    private gestorCiteServicio: GestorCiteService,
    private plantillaServicio: PlantillaService,
    private aprobacionFirmaServicio: AprobacionFirmaService,
    private usuarioInternoService: UsuarioInternoService,
    private configService: ConfigService,
    private readonly mensajeriaServicio: MensajeriaService,
    private participanteHojaRutaServicio: ParticipanteHojaRutaService,
    private archivoAdjuntoServicio: ArchivoAdjuntoService,
    private solicitudExternaEntradaServicio: SolicitudExternaEntradaService
  ) {
    super()
  }

  async listarHojasRutaPendientes(
    filtro: FiltroHojasRutaDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string
  ) {
    return await this.hojaRutaServicio.listarHojasRutaPendientes(
      undefined,
      filtro,
      participante,
      usuarioAuditoria
    )
  }

  async obtenerDetalleFormSolicitud(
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

    if (!hojaRuta) throw new NotFoundException(Messages.HOJA_RUTA_NOT_FOUND)

    // SIEMPRE SE DEVUELVE EL PRIMER DOCUMENTO GENERADO EN VENTANILLA
    const documento = hojaRuta.hojaRutaDocList[0]?.documento
    if (!documento) throw new NotFoundException(Messages.DOCUMENTO_NOT_FOUND)

    const plantillaDocumento = documento.plantillaDoc.datosPlantilla
    const compAdjunto = plantillaDocumento.componentes.find((compPlant) => {
      return compPlant.componente.etiqueta === EtiquetaComponente.archivoAdjunto
    })

    let valorAdjuntos: ValorArchivoAdjunto = { archivos: [] }
    if (compAdjunto) {
      const datoArchivos = documento.datos.find(
        (dato) =>
          dato.clave ===
          `${compAdjunto.componente.etiqueta}_${compAdjunto.posicion}`
      )
      if (datoArchivos) {
        valorAdjuntos = datoArchivos.valor.valor as ValorArchivoAdjunto
      }
    }

    const datosRespuesta: RespuestaSolicitudDto = {
      tipoPersona: (documento.resumen.solicitante as ParamSolicitante) || '',
      tipoInstitucion: documento.resumen.tipoInstitucion || '',
      institucion: documento.resumen.institucion || '',
      idGobBo: documento.resumen.idGobBo || '',
      asunto: documento.resumen.asunto || '',
      correo: documento.resumen.correo || '',
      observaciones: documento.resumen.observaciones || '',
      remitente: documento.resumen.remitente || '',
      cargo: documento.resumen.cargo || '',
      citeReferencial: documento.resumen.citeReferencial || '',
      archivoPrincipal: documento.archivoGenerado
        ? {
            nombre: documento.archivoGenerado.nombreFisico,
            url: `${FileService.getUrlCompleta(documento.archivoGenerado?.nombreFisico, 'archivo')}`,
          }
        : undefined,
      adjuntos: valorAdjuntos.archivos.map((arch) => {
        return {
          ...arch,
          url: `${FileService.getUrlCompleta(arch.nombreUUID, 'adjunto')}`,
        }
      }),
      estado: hojaRuta.estado,
    }

    return datosRespuesta
  }

  async obtenerPlantillaFisico(transaction?: EntityManager) {
    const plantilla = await this.plantillaServicio.obtenerPlantillaComponentes(
      ID_PLANTILLA_DOCUMENTO_EXTERNO_PRESENCIAL,
      transaction
    )
    if (!plantilla) {
      throw new NotFoundException(Messages.PLANTILLA_NOT_FOUND)
    }

    if (plantilla.estado !== EstadoPlantilla.PUBLICADO) {
      throw new NotFoundException(Messages.PLANTILLA_EXTERNA_DIGITAL_NOT_ACTIVE)
    }

    // CONFIGURACIÓN ÚNICA PARA VENTANILLA FÍSICA
    const config = configPorOrigen(IdRolEnum.VENTANILLA)[
      OrigenUploadFile.VENTANILLA
    ]

    const resultado = {
      cantidad: config.cantidadMaximaArchivos,
      tamanioMaximoBytes: config.tamanioMaximo,
    }
    return resultado
  }

  async crearSolicitud(
    datos: CrearSolicitudDto,
    participante: ParticipanteAuditoria,
    adjuntoRequerido: boolean,
    usuarioAuditoria: string,
    rolAuditoria: string,
    transaction?: EntityManager
  ) {
    const { participanteSeleccionado } = this.obtenerParticipanteAuditoria(
      'para recepcionar la solicitud',
      participante
    )

    if (participanteSeleccionado.tipo !== ParamTipoParticipanteHR.VENTANILLA) {
      throw new PreconditionFailedException(
        'No tiene los privilegios suficientes para registrar solicitudes'
      )
    }

    const usuario =
      await this.usuarioInternoService.buscarUsuarioRolPorId(usuarioAuditoria)

    const existeUsuario = usuario
    const usuarioActivo = usuario?.estado === UsuarioEstado.ACTIVE
    const tieneRolVentanillaActivo = usuario?.usuarioRol?.some(
      (uRol) =>
        uRol.idRol === IdRolEnum.VENTANILLA && uRol.estado === RolEstado.ACTIVE
    )

    if (!existeUsuario || !usuarioActivo || !tieneRolVentanillaActivo) {
      throw new PreconditionFailedException(Messages.USER_NOT_FOUND)
    }

    let datosVentanilla: ArmarDocumentoExternoDto = {
      correo: datos.correo,
      tipoInstitucion: datos.tipoInstitucion,
      solicitante: datos.tipoPersona,
      asunto: datos.asunto,
      clasificacion: CLASIFICIACION_DOCUMENTO_VENTANILLA_FISICA,
      archivos: datos.archivos || [],
      remitente: datos.remitente,
      cargo: datos.cargo,
      citeReferencial: datos.citeReferencial,
      observaciones: datos.observaciones,
      idGobBo: datos.idGobBo,
    }

    // verificamos que la entidad gobBo exista
    let tituloParticipante = ''
    if (
      datos.tipoPersona === ParamSolicitante.ENTIDAD_PUBLICA &&
      datos.idGobBo
    ) {
      const entidades = await this.entidadServicio.entidadesGobBo()
      const entidad = entidades.find((entidad) => entidad.id === datos.idGobBo)
      if (!entidad) {
        throw new PreconditionFailedException(
          'La entidad seleccionada no existe'
        )
      }
      datosVentanilla = {
        ...datosVentanilla,
        nombreEntidadGobBo: entidad.nombre,
        institucion: entidad.nombre,
      }
      tituloParticipante = entidad.nombre
    } else {
      datosVentanilla = {
        ...datosVentanilla,
        institucion: datos.nombreInstitucion,
      }
      tituloParticipante =
        datos.tipoPersona === ParamSolicitante.PERSONA_NATURAL
          ? 'Ciudadano'
          : datos.nombreInstitucion || ''
    }

    const plantilla = await this.plantillaServicio.obtenerPlantillaComponentes(
      ID_PLANTILLA_DOCUMENTO_EXTERNO_PRESENCIAL,
      transaction
    )

    if (plantilla.estado !== EstadoPlantilla.PUBLICADO) {
      throw new NotFoundException(Messages.PLANTILLA_EXTERNA_FISICA_NOT_ACTIVE)
    }

    const {
      valores,
      resumen,
      archivosTemporalesParaMover,
      archivosParaEliminar,
    } = await this.solicitudCiudadanoServicio.armarDocumentoExterno(
      datosVentanilla,
      OrigenUploadFile.VENTANILLA,
      plantilla,
      undefined,
      {
        tipo: participanteSeleccionado.tipo,
        idTipo: participanteSeleccionado.idTipo,
        nombreTipo: participanteSeleccionado.nombreTipo,
      },
      adjuntoRequerido,
      usuarioAuditoria,
      rolAuditoria,
      transaction
    )

    const op = async (transaction: EntityManager) => {
      const { nuevoDocumento } = await this.documentoServicio.crearDocumento(
        {
          valores: valores,
          resumen: resumen as ResumenJSON,
          idOrganismo: participanteSeleccionado.organismo || null,
          datosPlantilla: plantilla,
        },
        null,
        usuarioAuditoria,
        transaction
      )

      const datosParticipanteTieneHR: ParticipanteHojaRutaJSON = {
        idTipo: participanteSeleccionado.idTipo,
        idUsuario: usuarioAuditoria,
        nombrePersona: UtilService.armarNombreCompleto(usuario.persona), // Se llena el nombre de la persona para identificar que persona fue la que recepciono la correspondencia
        tipo: participanteSeleccionado.tipo,
        titulo: participanteSeleccionado.nombreTipo,
        fechaAsignacion: dayjs().toDate(),
        proveido: '-',
      }

      const nuevaHojaRuta = await this.hojaRutaServicio.crearHojaRuta(
        {
          asunto: datosVentanilla.asunto,
          idDocumento: nuevoDocumento.id,
          solicitante: datos.tipoPersona,
          idOrganismo: participanteSeleccionado.organismo,
          origenHojaRuta: OrigenHojaRuta.EXTERNO_FISICO,
          idHojaRutaPadre: null,
          estaConParticipante: datosParticipanteTieneHR,
          datosSolicitante: {
            idTipoParticipante: null,
            tipoParticipante: null,
            nombrePersona: datos.remitente,
            genero: datos.genero,
            fotoPerfil: datos.fotoPerfil,
            titulo: tituloParticipante,
            solicitante: datos.tipoPersona,
            idUsuario: null,
          },
          idVentanillaOrigen: participanteSeleccionado.idTipo,
          datosOrigen: {
            origen: OrigenHojaRuta.EXTERNO_FISICO,
            tipoParticipante: participanteSeleccionado.tipo,
            idTipoParticipante: participanteSeleccionado.idTipo,
            nombre: UtilService.armarNombreCompleto(usuario.persona),
            titulo: participanteSeleccionado.nombreTipo,
            idUsuario: usuarioAuditoria,
          },
        },
        {
          tipo: participanteSeleccionado.tipo,
          idTipo: participanteSeleccionado.idTipo,
          idUsuario: usuarioAuditoria,
          esInterino: null, // porque se trata de un usuario de tipo VENTANILLA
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

      const recepcionSolicitudExterna =
        await this.solicitudExternaEntradaServicio.crearSolicitudExternaEntrada(
          {
            idTransaccion: uuid(),
            datosRecibidos: datos,
            datosRespuesta: {},
            idHojaRuta: nuevaHojaRuta.id,
            citeHR: null,
            estaCon: datosParticipanteTieneHR,
            remitente:
              datos.tipoPersona === ParamSolicitante.PERSONA_NATURAL ||
              datos.tipoPersona === ParamSolicitante.USUARIO_INTERNO
                ? datos.remitente
                : datos.nombreInstitucion,
            origenEntrada: OrigenHojaRuta.EXTERNO_FISICO,
          },
          usuarioAuditoria,
          transaction
        )

      await this.archivoAdjuntoServicio.procesarArchivosAdjuntos(
        archivosTemporalesParaMover,
        archivosParaEliminar
      )

      return {
        id: nuevaHojaRuta.id,
        recepcionSolicitudExterna: recepcionSolicitudExterna.id,
      }
    }

    return transaction
      ? await op(transaction)
      : await this.hojaRutaServicio.runTransaction(op)
  }

  async crearSolicitudYGenerarCITE(
    datos: CrearSolicitudDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    rolAuditoria: string,
    transaction?: EntityManager
  ) {
    const objLog = { ...datos, tipoParticipante: participante.tipo }
    this.logInfo(objLog, 'creando solicitud y CITE')
    const { idRegional } = this.obtenerParticipanteAuditoria(
      'para recepcionar la solicitud',
      participante
    )

    const op = async (transaction: EntityManager) => {
      const nuevaHojaRuta = await this.crearSolicitud(
        datos,
        participante,
        false,
        usuarioAuditoria,
        rolAuditoria,
        transaction
      )
      const { nuevoCite, idCite } =
        await this.gestorCiteServicio.generarCiteHojaRuta(
          nuevaHojaRuta.id,
          {
            idRegional: idRegional,
            origen: OrigenCite.EXTERNO_FISICO,
            copia: false,
          },
          usuarioAuditoria,
          transaction,
          objLog
        )
      const datosActualizar: ActualizarHojaRutaDto = {
        estado: EstadoHojaRuta.CREADO,
        idCite: idCite.id,
      }

      await this.hojaRutaServicio.actualizarHojaRuta(
        nuevaHojaRuta.id,
        datosActualizar,
        usuarioAuditoria,
        transaction
      )

      await this.solicitudExternaEntradaServicio.actualizarSolicitudExternaEntrada(
        nuevaHojaRuta.recepcionSolicitudExterna,
        {
          citeHR: nuevoCite,
        },
        usuarioAuditoria,
        transaction
      )

      if (String(process.env.MSJ_ENVIO_CORREO_HABILITADO) === 'true') {
        if (datos.correo) {
          const url = this.configService.get(`URL_FRONTEND`)
          const nombreEntidad =
            await this.entidadServicio.buscarEntidadConfigurada(transaction)
          const template =
            TemplateEmailService.armarPlantillaRecepcionarSolicitud(
              `${nombreEntidad?.nombre || ''}`,
              `${datos.remitente}`,
              `${dayjs().format('YYYY-MM-DD HH:mm')}`,
              `${datos.asunto}`,
              `${nuevoCite}`,
              `${url}verificar-documento`
            )

          await this.mensajeriaServicio.sendEmail(
            datos.correo, // correo
            `${nombreEntidad?.nombre} - Sistema de correspondencia Londra`, //asunto
            template, //contenido
            `${nombreEntidad?.nombre} ${process.env.MSJ_DE}` //remitente
          )
        }
      }

      return { id: nuevaHojaRuta.id, cite: nuevoCite }
    }
    return transaction
      ? await op(transaction)
      : await this.hojaRutaServicio.runTransaction(op)
  }

  async modificarSolicitud(
    idHojaRuta: string,
    datos: ActualizarSolicitudDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    rolAuditoria: string,
    transaction?: EntityManager
  ) {
    const { idTipoParticipante, nombreTipo } =
      this.obtenerParticipanteAuditoria(
        'para modificar la solicitud',
        participante
      )

    // VERIFICAMOS QUE LA HOJA DE RUTA ESTE EN LA BANDEJA DEL PARTICIPANTE
    const { hojaRuta } =
      await this.hojaRutaServicio.verificarParticipanteEnHojaRuta(
        idHojaRuta,
        participante,
        datos.realizarAccionComo,
        usuarioAuditoria
      )

    const documentoList = await this.hojaRutaServicio.buscarDocumentos(
      idHojaRuta,
      transaction
    )

    if (documentoList.length === 0) {
      throw new Error('No existen documentos')
    }
    const documento = documentoList[0]

    let datosFinales: ArmarDocumentoExternoDto = {
      asunto: datos.asunto,
      correo: datos.correo,
      solicitante: datos.tipoPersona,
      observaciones: datos.observaciones,
      clasificacion: CLASIFICIACION_DOCUMENTO_VENTANILLA_FISICA,
      remitente: datos.remitente,
      archivos: datos.archivos || [],
      ...(hojaRuta.cite?.cite
        ? {
            compCite: {
              hojaRuta: hojaRuta.cite.cite,
              cite: documento.cite?.cite ? documento.cite.cite : undefined,
              fecha: documento.cite?.cite
                ? dayjs(documento.cite.fechaCreacion).format('DD/MM/YYYY')
                : undefined,
              codigo: VALOR_CODIGO,
            },
          }
        : {}),
      ...(datos.tipoPersona === ParamSolicitante.ENTIDAD_PRIVADA ||
      datos.tipoPersona === ParamSolicitante.ENTIDAD_PUBLICA
        ? {
            cargo: datos.cargo,
            tipoInstitucion:
              datos.tipoPersona === ParamSolicitante.ENTIDAD_PRIVADA
                ? TipoInstitucionEnum.PRIVADA
                : TipoInstitucionEnum.PUBLICA,
            idGobBo: datos.idGobBo,
            citeReferencial: datos.citeReferencial,
          }
        : {}),
    }

    let tituloParticipante = ''
    if (
      datos.tipoPersona === ParamSolicitante.ENTIDAD_PUBLICA &&
      datos.idGobBo
    ) {
      const entidades = await this.entidadServicio.entidadesGobBo()
      const entidad = entidades.find((entidad) => entidad.id === datos.idGobBo)
      if (!entidad) {
        throw new PreconditionFailedException(
          'La entidad seleccionada no existe'
        )
      }
      datosFinales = {
        ...datosFinales,
        nombreEntidadGobBo: entidad.nombre,
        institucion: entidad.nombre,
      }
      tituloParticipante = entidad.nombre
    } else {
      datosFinales = {
        ...datosFinales,
        institucion:
          datos.tipoPersona === ParamSolicitante.ENTIDAD_PRIVADA
            ? datos.nombreInstitucion
            : '',
      }
      tituloParticipante =
        datos.tipoPersona === ParamSolicitante.PERSONA_NATURAL
          ? 'Ciudadano'
          : datos.nombreInstitucion || ''
    }

    const op = async (transaction: EntityManager) => {
      const {
        valores,
        resumen,
        archivosTemporalesParaMover,
        archivosParaEliminar,
      } = await this.solicitudCiudadanoServicio.armarDocumentoExterno(
        datosFinales,
        OrigenUploadFile.VENTANILLA,
        documento.plantillaDoc?.datosPlantilla,
        documento.id,
        {
          idTipo: idTipoParticipante,
          tipo: participante.tipo,
          nombreTipo: nombreTipo,
        },
        true,
        usuarioAuditoria,
        rolAuditoria,
        transaction
      )

      await this.documentoServicio.modificarDocumento(
        documento.id,
        {
          valores: valores,
          resumen: resumen as ResumenJSON,
        },
        idTipoParticipante,
        usuarioAuditoria,
        transaction
      )

      await this.hojaRutaServicio.actualizarHojaRuta(
        idHojaRuta,
        {
          asunto: datosFinales.asunto,
          solicitante: datosFinales.solicitante,
          datosSolicitante: {
            idTipoParticipante: null,
            tipoParticipante: null,
            nombrePersona: datos.remitente,
            titulo: tituloParticipante,
            solicitante: datos.tipoPersona,
            idUsuario: null,
          },
          remitente:
            datos.tipoPersona === ParamSolicitante.PERSONA_NATURAL ||
            datos.tipoPersona === ParamSolicitante.USUARIO_INTERNO
              ? datos.remitente
              : datos.nombreInstitucion,
        },
        usuarioAuditoria,
        transaction
      )

      if (hojaRuta.solicitudesExternasEntrada) {
        await this.solicitudExternaEntradaServicio.actualizarSolicitudExternaEntrada(
          hojaRuta.solicitudesExternasEntrada.id,
          {
            remitente:
              datos.tipoPersona === ParamSolicitante.PERSONA_NATURAL ||
              datos.tipoPersona === ParamSolicitante.USUARIO_INTERNO
                ? datos.remitente
                : datos.nombreInstitucion,
          },
          usuarioAuditoria,
          transaction
        )
      }

      await this.archivoAdjuntoServicio.procesarArchivosAdjuntos(
        archivosTemporalesParaMover,
        archivosParaEliminar
      )

      return { id: idHojaRuta }
    }

    return transaction
      ? await op(transaction)
      : await this.hojaRutaServicio.runTransaction(op)
  }

  async eliminarSolicitud(
    idHojaRuta: string,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const op = async (transaction: EntityManager) => {
      const hojaRuta =
        await this.hojaRutaServicio.obtenerDetallePorParticipante(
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

      if (hojaRuta.estado === EstadoHojaRuta.NUEVO && !hojaRuta.idCite) {
        await this.hojaRutaServicio.eliminarHojaRuta(
          idHojaRuta,
          participante,
          undefined, // realizarAccionComo
          usuarioAuditoria,
          transaction
        )
      } else {
        throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_ELIMINABLE)
      }
      return { id: idHojaRuta }
    }

    return transaction
      ? await op(transaction)
      : await this.hojaRutaServicio.runTransaction(op)
  }

  async derivarSolicitud(
    idHojaRuta: string,
    datos: DerivarHojaRutaDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    rolAuditoria: string,
    transaction?: EntityManager
  ) {
    if (datos.derivaciones.length === 0) {
      throw new PreconditionFailedException(
        'No se ha seleccionado ningún destinatario para la derivación'
      )
    }

    const op = async (transaction: EntityManager) => {
      const { hojaRuta } = await this._guardarDocumentoSolicitud(
        idHojaRuta,
        usuarioAuditoria,
        participante,
        datos.realizarAccionComo,
        rolAuditoria,
        transaction
      )
      await this._derivarHojaRuta(
        hojaRuta, // DATOS DE LA HOJA DE RUTA AL MOMENTO DE DERIVAR LA SOLICITUD
        datos,
        usuarioAuditoria,
        participante,
        transaction
      )
      return {
        id: idHojaRuta,
      }
    }

    return transaction
      ? await op(transaction)
      : await this.hojaRutaServicio.runTransaction(op)
  }

  private async _guardarDocumentoSolicitud(
    idHojaRuta: string,
    usuarioAuditoria: string,
    participante: ParticipanteAuditoria,
    realizarAccionComo: RealizarAccionComo | undefined,
    rolAuditoria: string,
    transaction: EntityManager
  ) {
    const { idTipoParticipante, idRegional, nombreTipo } =
      this.obtenerParticipanteAuditoria(
        'para guardar la solicitud',
        participante,
        realizarAccionComo
      )

    const hojaRuta = await this.hojaRutaServicio.obtenerDetallePorParticipante(
      idHojaRuta,
      {
        tipo: participante.tipo,
        ids: [idTipoParticipante],
      },
      usuarioAuditoria,
      transaction
    )

    if (!hojaRuta) throw new NotFoundException(Messages.HOJA_RUTA_NOT_FOUND)

    let citeHojaRuta = hojaRuta.cite?.cite

    if (
      [EstadoHojaRuta.NUEVO, EstadoHojaRuta.CREADO].includes(
        hojaRuta.estado as EstadoHojaRuta
      )
    ) {
      const documentosOrdenados = hojaRuta.hojaRutaDocList.sort((a, b) =>
        a.id.localeCompare(b.id)
      )
      const documento = documentosOrdenados[0]?.documento
      if (!documento) throw new NotFoundException(Messages.DOCUMENTO_NOT_FOUND)

      if (!hojaRuta.cite) {
        const { idCite, nuevoCite } =
          await this.gestorCiteServicio.generarCiteHojaRuta(
            hojaRuta.id,
            {
              idRegional: idRegional,
              origen: OrigenCite.EXTERNO_FISICO,
              copia: false,
            },
            usuarioAuditoria,
            transaction
          )

        const datosActualizar: ActualizarHojaRutaDto = {
          estado: EstadoHojaRuta.CREADO,
          idCite: idCite.id,
        }

        await this.hojaRutaServicio.actualizarHojaRuta(
          hojaRuta.id,
          datosActualizar,
          usuarioAuditoria,
          transaction
        )
        citeHojaRuta = nuevoCite

        if (String(process.env.MSJ_ENVIO_CORREO_HABILITADO) === 'true') {
          if (documento.resumen.correo) {
            const url = this.configService.get(`URL_FRONTEND`)
            const nombreEntidad =
              await this.entidadServicio.buscarEntidadConfigurada(transaction)
            const template =
              TemplateEmailService.armarPlantillaRecepcionarSolicitud(
                `${nombreEntidad?.nombre || ''}`,
                `${documento.resumen.remitente}`,
                `${dayjs().format('YYYY-MM-DD HH:mm')}`,
                `${documento.resumen.asunto}`,
                `${nuevoCite}`,
                `${url}verificar-documento`
              )

            await this.mensajeriaServicio.sendEmail(
              documento.resumen.correo, //asunto
              `${nombreEntidad?.nombre} - Sistema de correspondencia Londra`, //Asunto
              template, //contenido
              `${nombreEntidad?.nombre} ${process.env.MSJ_DE}` //remitente
            )
          }
        }
      }

      if (!documento.cite) {
        // GENERAMOS EL FLUJO DE UN DOCUMENTO EXTERNO FÍSICO Y ACTUALIZAMOS EL DOCUMENTO
        await this.solicitudCiudadanoServicio.actualizarDocumentoConCite(
          {
            id: documento.id,
            resumen: documento.resumen,
            plantilla: documento.plantillaDoc.datosPlantilla,
            nroCiclo: documento.revisionDoc?.cicloActual || 1,
          },
          OrigenUploadFile.VENTANILLA,
          usuarioAuditoria,
          citeHojaRuta,
          EstadoDocumento.REVISADO,
          {
            idTipo: idTipoParticipante,
            tipo: participante.tipo,
            nombreTipo,
          },
          idRegional,
          undefined,
          rolAuditoria,
          transaction
        )

        await this.generarFlujoDocumentoVentanillaFisica(
          {
            idDocumento: documento.id,
            nroCiclo: documento.revisionDoc?.cicloActual || 1,
            validezLegal: documento.plantillaDoc.datosPlantilla.validezLegal,
            datos: documento.datos,
            datosPlantilla: documento.plantillaDoc.datosPlantilla,
            idUsuarioPropietario: documento.idUsuarioPropietario,
          },
          usuarioAuditoria,
          transaction
        )
      }
    }

    return { hojaRuta }
  }

  private async _derivarHojaRuta(
    hojaRuta: HojaRuta,
    datos: DerivarHojaRutaDto,
    usuarioAuditoria: string,
    participante: ParticipanteAuditoria,
    transaction: EntityManager
  ) {
    let idDocPrincipalDerivacion: undefined | string = undefined

    // VENTANILLA NO PUEDE DERIVAR SOLO COPIAS
    const derivacionOriginal = datos.derivaciones.find(
      (derivacion) => derivacion.tipoDerivacion === TipoDerivacion.ORIGINAL
    )
    if (!derivacionOriginal) {
      throw new PreconditionFailedException(
        'No puede derivar solo copias, debe derivar la solicitud original.'
      )
    }

    // HOJA DE RUTA ES COPIA
    if (hojaRuta?.cite?.copia) {
      // BUSCAMOS LA ULTIMA DERIVACIÓN DE UNA COPIA PARA OBTENER EL DOCUMENTO PRINCIPAL
      const ultimaDerivacion =
        await this.derivacionServicio.obtenerUltimaDerivacion(
          hojaRuta.id,
          transaction
        )
      if (!ultimaDerivacion) {
        throw new PreconditionFailedException(Messages.DERIVACION_NOT_FOUND)
      }

      idDocPrincipalDerivacion = ultimaDerivacion.idDocumentoPrincipal
    }

    // HOJA DE RUTA ES ORIGINAL
    if (
      !hojaRuta?.cite?.cite ||
      (hojaRuta?.cite?.cite && !hojaRuta?.cite?.copia)
    ) {
      const documentosOrdenados = hojaRuta.hojaRutaDocList.sort((a, b) =>
        a.id.localeCompare(b.id)
      )
      const documento =
        documentosOrdenados[hojaRuta.hojaRutaDocList.length - 1]?.documento
      if (!documento) throw new NotFoundException(Messages.DOCUMENTO_NOT_FOUND)
      idDocPrincipalDerivacion = documento.id
    }
    // FIN HOJA DE RUTA ORIGINAL

    const derivaciones: DerivacionesHojaRutaDto[] = datos.derivaciones.map(
      (derivacion) => {
        const documentoPrincipal = derivacion.idDocumentoPrincipal
          ? derivacion.idDocumentoPrincipal
          : idDocPrincipalDerivacion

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
          },
          proveido: derivacion.proveido,
          otroProveido: derivacion.otroProveido,
          prioridad: derivacion.prioridad,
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

    if (datos.referencias && datos.referencias?.length > 0) {
      await this.hojaRutaServicio.crearReferenciasHojaRuta(
        datos.referencias,
        hojaRuta.id,
        usuarioAuditoria,
        transaction
      )
    }

    await this.derivacionServicio.derivarHojaRuta(
      derivaciones,
      hojaRuta.id,
      participante,
      datos.realizarAccionComo,
      OrigenCite.EXTERNO_FISICO,
      usuarioAuditoria,
      transaction
    )
  }

  private async generarFlujoDocumentoVentanillaFisica(
    documento: {
      idDocumento: string
      nroCiclo: number
      idUsuarioPropietario: string
      validezLegal: ParamValidezLegal
      datosPlantilla: DatosPlantillaDocumentoDto
      datos: { clave: string; valor: DatoJSON }[]
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const { participantePropietarioDe } =
      await this.solicitudCiudadanoServicio.generarFlujoDocumentoExterno(
        documento,
        usuarioAuditoria,
        transaction
      )

    // #region APROBACIÓN ARCH ADJUNTO Y PRINCIPAL
    const participantesESPropietarioDoc =
      documento.idUsuarioPropietario === usuarioAuditoria

    if (participantesESPropietarioDoc && participantePropietarioDe) {
      // Aprobación Documento Principal
      await this.aprobacionFirmaServicio.crearAprobacionesFirma(
        [participantePropietarioDe.id],
        documento.validezLegal,
        documento.idDocumento,
        usuarioAuditoria,
        transaction
      )

      // Aprobación Documentos adjuntos
      const compArchivoAdjuntoPlantilla =
        documento.datosPlantilla.componentes.find(
          (item) =>
            item.componente.etiqueta === EtiquetaComponente.archivoAdjunto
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
    // #endregion
  }

  async cerrarSolicitud(
    datos: CerrarSolicitudDto,
    idHojaRuta: string,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    rolAuditoria: string,
    transaction?: EntityManager
  ) {
    const { idTipoParticipante } = this.obtenerParticipanteAuditoria(
      'para cerrar la hoja de ruta',
      participante,
      datos.realizarAccionComo
    )

    const op = async (transaction: EntityManager) => {
      await this._guardarDocumentoSolicitud(
        idHojaRuta,
        usuarioAuditoria,
        participante,
        datos.realizarAccionComo,
        rolAuditoria,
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
          'No se puede cerrar la solicitud debido a que no se encontró al participante en la hoja de ruta.'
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

  async verificarCierreSolicitud(idHojaRuta: string) {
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

  async moverDeBandejaSolicitud(
    datos: DatosArchivarHojaRutaDto,
    bandeja: ParamBandeja,
    participante: ParticipanteAuditoria,
    rolAuditoria: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    if (rolAuditoria !== IdRolEnum.GESTOR_SALIDA) {
      throw new PreconditionFailedException(
        'No tiene los permisos suficientes para archivar la hoja de ruta'
      )
    }

    const { idTipoParticipante } = this.obtenerParticipanteAuditoria(
      'para archivar la hoja de ruta',
      participante
    )

    const op = async (transaction: EntityManager) => {
      const idsValidados = [...new Set(datos.idsHojaRuta)]

      for (const idHojaRuta of idsValidados) {
        const participanteHojaRuta =
          await this.participanteHojaRutaServicio.obtenerHojaRutaPorParticipante(
            idHojaRuta,
            {
              tipo: participante.tipo,
              ids: [idTipoParticipante],
              idUsuario: null, // PORQUE NO ESTA ASIGNADO A UN USUARIO EN ESPECIFICO
            },
            transaction
          )

        if (!participanteHojaRuta) {
          throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_FOUND)
        }

        if (participanteHojaRuta.bandeja === bandeja) continue

        if (
          participanteHojaRuta.bandeja === ParamBandeja.HOJAS_RUTA_PENDIENTES ||
          (bandeja === ParamBandeja.HOJAS_RUTA_ARCHIVADAS &&
            participanteHojaRuta.bandeja !==
              ParamBandeja.HOJAS_RUTA_ATENDIDAS) ||
          (bandeja === ParamBandeja.HOJAS_RUTA_ATENDIDAS &&
            participanteHojaRuta.bandeja !== ParamBandeja.HOJAS_RUTA_ARCHIVADAS)
        ) {
          throw new PreconditionFailedException(
            'No se puede mover la hoja de ruta a la bandeja seleccionada'
          )
        }

        await this.participanteHojaRutaServicio.actualizarParticipanteHojaRuta(
          participanteHojaRuta.id,
          {
            bandeja: bandeja,
          },
          usuarioAuditoria,
          transaction
        )
      }
      return idsValidados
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
}
