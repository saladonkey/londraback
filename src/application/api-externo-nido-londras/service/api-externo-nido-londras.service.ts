import { Injectable, NotFoundException } from '@nestjs/common'
import { BaseService } from '../../../common/base'
import {
  FiltroDescargarArchivoNidoDto,
  FiltroListaHojasRutaNidoDto,
  FiltroSeguimientoNidoDto,
  RecepcionarSolicitudNidoDto,
  RespuestaListaHojasRutaNidoDto,
  RespuestaRecepcionSolicitudNidoDto,
  RespuestaSeguimientoNidoDto,
} from '../dto'
import { SolicitudCiudadanoService } from '../../correspondencia/solicitudes-ciudadano/service'
import {
  CodigosRespuestaLondraEnum,
  CodigosRespuestaNidoEnum,
  USUARIO_SISTEMA,
} from '../../../common/constants'
import { ParticipanteAuditoria } from '../../../common/dto/abstract-controller.dto'
import {
  ParamSolicitante,
  ParamTipoParticipanteHR,
} from '../../../common/constants/parametro.enum'
import { VentanillaService } from '../../admin/ventanillas/service'
import { EntidadService } from '../../admin/entidades/service'
import dayjs from 'dayjs'
import { NidoLondrasException } from '../../../common/exceptions'
import { CargoService } from '../../admin/cargos/service'
import { FlujoDocumentoExternoService } from '../../correspondencia/bandeja-documentos/service'
import { SolicitudesExternasSalidaEstado } from '../../correspondencia/documentos/entity/solicitudes-externas-salida.entity'
import { EntityManager } from 'typeorm'
import { CiudadanoEntidadService } from '../../admin/ciudadano-entidad/service'
import { PermisosConfiguracionesService } from '../../admin/permisos-derivacion/service'
import { v4 as uuid } from 'uuid'
import { DocumentosStorageService } from '../../correspondencia/bandeja-documentos/service/documentos-storage.service'
import { ParamTipoArchivo } from '../dto/filtro-descarga-archivo-nido.dto'
import { SolicitudExternaSalienteService } from '../../correspondencia/documentos/service/solicitud-extern-saliente.service'
import { SolicitudExternaEntradaService } from '../../correspondencia/documentos/service'
import { ApiExternoNidoLondrasRepository } from '../repository'
import { RespuestaDocumentoSalidaDto } from '../../correspondencia/bandeja-documentos/dto'
import { DescargasPendientesSolicitudExternaEntrada } from '../../correspondencia/documentos/constant'
import { TipoPermisosDerivacionEnum } from '../../admin/permisos-derivacion/constant'
import { OrigenHojaRuta } from '../../correspondencia/hojas-ruta/constant'
import { HojaRuta } from '../../correspondencia/hojas-ruta/entity'
import { TipoDescargaArchivo } from '../../../core/external-services/nido-londras/types'
import { OrigenUploadFile } from '../../storage/dto/subir-archivos.dto'
import { UtilService } from '../../../common/lib/util.service'

@Injectable()
export class ApiExternoNidoLondrasService extends BaseService {
  constructor(
    private apiExternoNidoLondraRepositorio: ApiExternoNidoLondrasRepository,
    private solicitudCiudadanoServicio: SolicitudCiudadanoService,
    private ventanillaServicio: VentanillaService,
    private entidadServicio: EntidadService,
    private cargoService: CargoService,
    private flujoDocumentoExternoServicio: FlujoDocumentoExternoService,
    private documentosStorageServicio: DocumentosStorageService,
    private ciudadanoEntidadServicio: CiudadanoEntidadService,
    private permisosConfiguracionesServicio: PermisosConfiguracionesService,
    private solicitudExternaSalienteService: SolicitudExternaSalienteService,
    private solicitudExternaEntradaServicio: SolicitudExternaEntradaService
  ) {
    super()
  }

  async recepcionarSolicitudNido(datos: RecepcionarSolicitudNidoDto) {
    // verificar origen en gob.bo
    const entidadGobBoEncontrada =
      await this.entidadServicio.buscarEntidadPorIdGobBo(datos.idRemitente)

    if (!entidadGobBoEncontrada) {
      throw new NidoLondrasException({
        codigo: CodigosRespuestaLondraEnum.ERROR_VALIDACION,
        mensaje: `La entidad con id = "${datos.idRemitente}" no se encuentra registrada en GobBo`,
      })
    }
    // fin verificación de origen en gob.bo

    // Verificar si la solicitud ya fue recepcionada
    const solicitudEncontrada =
      await this.solicitudExternaEntradaServicio.buscarPorIdTransaccion(
        datos.idTransaccion
      )

    if (solicitudEncontrada) {
      if (solicitudEncontrada.origenEntrada !== OrigenHojaRuta.EXTERNO_API) {
        throw new NidoLondrasException({
          codigo: CodigosRespuestaLondraEnum.ERROR_VALIDACION,
          mensaje: `idTransacción es inválido (no corresponde a una solicitud de Nido)`,
        })
      }
      return solicitudEncontrada.datosRespuesta
    }

    const solicitudPorCiteEncontrada =
      await this.solicitudExternaEntradaServicio.buscarPorCiteDocumento(
        datos.documentoPrincipal.cite
      )
    if (solicitudPorCiteEncontrada) {
      const nuevaRespuesta = {
        ...solicitudPorCiteEncontrada.datosRespuesta,
        idTransaccion: datos.idTransaccion,
      }
      const sonIguales = UtilService.verificaSiSonIguales({
        obj1: datos,
        obj2: solicitudPorCiteEncontrada.datosRecibidos,
        camposExcluir: ['fechaHoraEnvio', 'idTransaccion'],
      })
      if (!sonIguales) {
        throw new NidoLondrasException({
          codigo: CodigosRespuestaLondraEnum.ERROR_VALIDACION,
          mensaje: `El cite "${datos.documentoPrincipal.cite}" ya fue recepcionado con otro contenido`,
        })
      }
      await this.solicitudExternaEntradaServicio.actualizarSolicitudExternaEntrada(
        solicitudPorCiteEncontrada.id,
        {
          datosRecibidos: datos,
          datosRespuesta: nuevaRespuesta,
          idTransaccion: datos.idTransaccion,
        },
        USUARIO_SISTEMA
      )
      return nuevaRespuesta
    }
    // fin verificación de solicitud recepcionada

    const archivos: Array<{ uuid: string; nombre: string }> = []

    // let cnt = 0
    const descargasPendientes: Array<DescargasPendientesSolicitudExternaEntrada> =
      []

    // ARCHIVO PRINCIPAL DESCAGRGA BAJO DEMANDA
    const nombreFisico = `${uuid()}.pdf`
    descargasPendientes.push({
      hash: datos.documentoPrincipal.hash,
      nombreOriginal: 'Documento principal',
      nombreFisico: nombreFisico,
      tipoDescarga: TipoDescargaArchivo.ARCHIVO_PRINCIPAL,
    })
    archivos.push({
      nombre: 'Documento principal',
      uuid: nombreFisico,
    })

    const archivoPrincipalEnAdjuntos = (datos.adjuntos || []).find(
      (adj) => adj.hash === datos.documentoPrincipal.hash
    )
    if (archivoPrincipalEnAdjuntos) {
      throw new NidoLondrasException({
        codigo: CodigosRespuestaLondraEnum.ERROR_VALIDACION,
        mensaje: `El hash del archivo "${archivoPrincipalEnAdjuntos.nombreDocumento}" del campo adjuntos es el mismo que el del documento principal`,
      })
    }

    for (const adjunto of datos.adjuntos || []) {
      // ESTOS ARCHIVOS SE DESCARGARAN A DEMANDA
      const nombreFisico = `${uuid()}.pdf`
      descargasPendientes.push({
        hash: adjunto.hash,
        nombreOriginal: adjunto.nombreDocumento,
        nombreFisico: nombreFisico,
        tipoDescarga: TipoDescargaArchivo.ARCHIVO_ADJUNTO,
      })
      archivos.push({
        nombre: adjunto.nombreDocumento,
        uuid: nombreFisico,
      })
    }

    const hashDuplicados = descargasPendientes.map((e) => e.hash)
    if (new Set(hashDuplicados).size !== hashDuplicados.length) {
      throw new NidoLondrasException({
        codigo: CodigosRespuestaLondraEnum.ERROR_VALIDACION,
        mensaje: `El campo adjuntos tiene items duplicados`,
      })
    }

    const op = async (transaction: EntityManager) => {
      // creamos el registro en la tabla entidad (idEntidadGobBo)
      let entidadRegistrada = await this.entidadServicio.buscarEntidadEnLocal(
        entidadGobBoEncontrada.id,
        transaction
      )
      if (!entidadRegistrada) {
        await this.entidadServicio.crearEntidadParaNido(
          {
            idEntidadGobBo: entidadGobBoEncontrada.id,
            nombre: entidadGobBoEncontrada.nombre,
            sigla: entidadGobBoEncontrada.sigla,
          },
          USUARIO_SISTEMA,
          transaction
        )

        entidadRegistrada = await this.entidadServicio.buscarEntidadEnLocal(
          entidadGobBoEncontrada.id,
          transaction
        )
      }
      if (!entidadRegistrada) throw new Error('Entidad no encontrada')

      // creamos el registro en la tabla ciudadano_entidad  (USUARIO_SISTEMA, idEntidadGobBo)
      let ciudadanoEntidad =
        await this.ciudadanoEntidadServicio.buscarPorIdEntidadGobBo(
          {
            nroDocumento: '0',
            idEntidadGobBo: entidadGobBoEncontrada.id,
          },
          transaction
        )

      if (!ciudadanoEntidad) {
        await this.ciudadanoEntidadServicio.crear(
          {
            idEntidad: entidadRegistrada.id,
            nroDocumento: '0',
          },
          USUARIO_SISTEMA,
          transaction
        )

        ciudadanoEntidad =
          await this.ciudadanoEntidadServicio.buscarPorIdEntidadGobBo(
            {
              nroDocumento: '0',
              idEntidadGobBo: entidadGobBoEncontrada.id,
            },
            transaction
          )
      }
      if (!ciudadanoEntidad) throw new Error('Ciudadano entidad no encontrado')

      // ingresamos la solicitud como USUARIO_SISTEMA de la entidad destino
      const participante: ParticipanteAuditoria = {
        tipo: ParamTipoParticipanteHR.ENTIDAD,
        datosParticipante: [
          {
            idTipo: entidadRegistrada.id,
            tipo: ParamTipoParticipanteHR.ENTIDAD,
            nombreTipo: entidadRegistrada.nombre,
            esInterino: undefined,
            esMAE: undefined,
            estadoAsignacionCargo: undefined,
            organismo: undefined,
            regional: undefined,
            tipoAsignacionCargo: undefined,
          },
        ],
      }

      const destinatarios =
        await this.permisosConfiguracionesServicio.opcionesParaVentanillaDigital()

      const vDigital = destinatarios.shift()

      if (!vDigital) {
        throw new NidoLondrasException({
          codigo: CodigosRespuestaLondraEnum.ERROR_VENTANILLA_NO_DISPONIBLE,
          mensaje:
            'No se tiene configurado los permisos de derivación para la ventanilla digital',
        })
      }

      const { id: idHojaRuta } =
        await this.solicitudCiudadanoServicio.crearSolicitud(
          {
            archivos: archivos,
            asunto: datos.asunto,
            solicitante: ParamSolicitante.ENTIDAD_PUBLICA,
            cargo: datos.cargo,
            citeReferencial: datos.hojaRuta,
            derivacion: {
              idTipo: vDigital.idTipo,
              idUsuario: vDigital.idUsuario,
              tipo: vDigital.tipo,
              cargoInterino: vDigital.cargoInterino,
            },
            institucion: entidadRegistrada.nombre,
            idEntidadGobBo: entidadRegistrada.idEntidadGobBo,
            remitente: datos.remitente,
          },
          OrigenUploadFile.NIDO_LONDRAS,
          participante,
          USUARIO_SISTEMA,
          undefined,
          transaction
        )

      await this.solicitudCiudadanoServicio.enviarSolicitud(
        idHojaRuta,
        OrigenUploadFile.NIDO_LONDRAS,
        participante,
        USUARIO_SISTEMA,
        '',
        undefined,
        true,
        transaction
      )

      const nuevaHojaRuta =
        await this.solicitudCiudadanoServicio.resultadoEnviarSolicitud(
          idHojaRuta,
          USUARIO_SISTEMA,
          transaction
        )

      const respuesta: RespuestaRecepcionSolicitudNidoDto = {
        idTransaccion: datos.idTransaccion,
        hojaRutaDestinatario: nuevaHojaRuta.citeHojaRuta,
        fechaCreacion: dayjs().toISOString(), // Fecha de recepción
      }

      let tipoParticipante: ParamTipoParticipanteHR | null = null
      switch (vDigital.tipo) {
        case TipoPermisosDerivacionEnum.CARGO:
          tipoParticipante = ParamTipoParticipanteHR.CARGO
          break
        case TipoPermisosDerivacionEnum.VENTANILLA:
          tipoParticipante = ParamTipoParticipanteHR.VENTANILLA
          break
        case TipoPermisosDerivacionEnum.VENTANILLA_DIGITAL:
          tipoParticipante = ParamTipoParticipanteHR.VENTANILLA
          break
        case TipoPermisosDerivacionEnum.GESTOR_CORRESPONDENCIA:
          tipoParticipante = ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA
          break
        case TipoPermisosDerivacionEnum.UNIDAD:
          tipoParticipante = ParamTipoParticipanteHR.UNIDAD
          break
      }

      await this.solicitudExternaEntradaServicio.crearSolicitudExternaEntrada(
        {
          idTransaccion: datos.idTransaccion,
          idHojaRuta,
          datosRecibidos: datos,
          datosRespuesta: respuesta,
          estaCon: {
            idTipo: vDigital.idTipo,
            idUsuario: vDigital.idUsuario,
            titulo: vDigital.tipo,
            nombrePersona: vDigital.nombre,
            fechaAsignacion: dayjs().toDate(),
            proveido: '-',
            tipo: tipoParticipante,
          },
          citeHR: nuevaHojaRuta.citeHojaRuta,
          remitente: datos.remitente,
          origenEntrada: OrigenHojaRuta.EXTERNO_API,
          descargasPendientes: descargasPendientes,
        },
        USUARIO_SISTEMA,
        transaction
      )

      return respuesta
    }

    return await this.entidadServicio.runTransaction(op)
  }

  async armarSeguimientoParaNido(filtro: FiltroSeguimientoNidoDto) {
    this.logger.debug(filtro)

    const { citeHojaRuta } = filtro

    let hojaRuta: HojaRuta | null = null

    try {
      hojaRuta =
        await this.solicitudCiudadanoServicio.buscarSolicitudPorCite(
          citeHojaRuta
        )
    } catch (e) {
      if (e instanceof NotFoundException) {
        throw new NidoLondrasException({
          codigo: CodigosRespuestaLondraEnum.ERROR_HOJA_RUTA_NO_DISPONIBLE,
        })
      }
      throw e
    }

    if (hojaRuta.origen === OrigenHojaRuta.INTERNO) {
      throw new NidoLondrasException({
        codigo: CodigosRespuestaLondraEnum.ERROR_HOJA_RUTA_NO_DISPONIBLE,
      })
    }

    const derivaciones =
      await this.solicitudCiudadanoServicio.obtenerUltimaDerivacion(hojaRuta.id)

    const buscaUnidad = {
      CARGO: async (idTipo: string) => {
        const cargo = await this.cargoService.buscarPorId(idTipo)
        return cargo?.organismo?.nombre || ''
      },
      VENTANILLA: async (idTipo: string) => {
        const ventanilla =
          await this.ventanillaServicio.obtenerPorIdConOrganismo(idTipo)
        return ventanilla?.organismo?.nombre || ''
      },
    }

    const organismo: string =
      (await buscaUnidad?.[hojaRuta.estaCon.tipo]?.(hojaRuta.estaCon.idTipo)) ??
      (await this.entidadServicio.buscarEntidadConfigurada().then((entidad) => {
        return entidad?.sigla || ''
      }))

    const respuesta: RespuestaSeguimientoNidoDto = {
      fechaAsignacion: derivaciones?.fechaCreacion || '', // fecha de última derivación
      asunto: hojaRuta.asunto, // asunto de la hoja de ruta
      estado: hojaRuta.estado, // estado de la hoja de ruta
      responsable: hojaRuta.estaCon.nombrePersona, // última derivación "es con"
      cargo: hojaRuta.estaCon.titulo, // del participante con el que se encuentra la hoja de ruta
      unidad: organismo || '', // del participante con el que se encuentra la hoja de ruta
      observacion: '',
    }
    return respuesta
  }

  async actualizarEstadoSolicitudNido(
    respuestaNido: RespuestaDocumentoSalidaDto
  ) {
    const respuestaExitosa =
      respuestaNido.codigoRespuesta ===
      CodigosRespuestaNidoEnum.SOLICITUD_ENVIADA_Y_ENTREGADA

    const nuevoEstado = respuestaExitosa
      ? SolicitudesExternasSalidaEstado.ACEPTADO
      : SolicitudesExternasSalidaEstado.RECHAZADO

    if (nuevoEstado === SolicitudesExternasSalidaEstado.ACEPTADO) {
      if (!respuestaNido.datos.hojaRuta) {
        throw new NidoLondrasException({
          codigo: CodigosRespuestaLondraEnum.ERROR_VALIDACION,
          mensaje: 'Se requiere el cite de la hoja de ruta',
        })
      }
      if (!respuestaNido.datos.fechaRecepcion) {
        throw new NidoLondrasException({
          codigo: CodigosRespuestaLondraEnum.ERROR_VALIDACION,
          mensaje: 'Se requiere la fecha de recepción',
        })
      }
    }

    const idTransaccion = respuestaNido.datos.idTransaccion

    const solicitudRegistrada =
      await this.solicitudExternaSalienteService.obtenerSolicitudExternaPorIdTransaccion(
        idTransaccion
      )

    if (!solicitudRegistrada) {
      throw new NidoLondrasException({
        codigo: CodigosRespuestaLondraEnum.ERROR_VALIDACION,
        mensaje: 'El código de transacción es inválido',
      })
    }

    if (
      solicitudRegistrada.estadoSolicitud ===
      SolicitudesExternasSalidaEstado.ACEPTADO
    ) {
      return
    }

    // GUARDANDO RESPUESTA
    await this.flujoDocumentoExternoServicio.guardarRespuestaDocumentoExterno(
      idTransaccion,
      respuestaNido,
      nuevoEstado,
      USUARIO_SISTEMA
    )
  }

  async descargarArchivoNido(filtros: FiltroDescargarArchivoNidoDto) {
    const { hash, tipo, idTransaccion } = filtros
    this.logger.debug(filtros)

    const solicitudExterna =
      await this.solicitudExternaSalienteService.obtenerDocumentoSolicitudExternaPorIdTransaccion(
        idTransaccion
      )
    if (!solicitudExterna) {
      throw new NidoLondrasException({
        codigo: CodigosRespuestaLondraEnum.ERROR_VALIDACION,
        mensaje: 'El código de transacción es inválido',
      })
    }

    let documentoSolicitado: null | { nombreFisico: string } = null

    const documentoExterno = solicitudExterna.documento.archivoGenerado

    const listArchivosAdjuntos =
      solicitudExterna.documento.archivoAdjuntoList || []

    if (tipo === ParamTipoArchivo.ArchivoAdjunto) {
      const archivoAdjunto = listArchivosAdjuntos.find(
        (archivo) => archivo.hashArchivo === hash
      )
      if (!archivoAdjunto) {
        throw new NidoLondrasException({
          codigo: CodigosRespuestaLondraEnum.ERROR_ARCHIVO_NO_DISPONIBLE,
          mensaje: 'Archivo no encontrado',
        })
      }
      documentoSolicitado = {
        nombreFisico: archivoAdjunto.nombreFisico,
      }
    }

    if (tipo === ParamTipoArchivo.ArchivoPrincipal) {
      if (documentoExterno?.hashArchivo !== hash) {
        throw new NidoLondrasException({
          codigo: CodigosRespuestaLondraEnum.ERROR_ARCHIVO_NO_DISPONIBLE,
          mensaje: 'Archivo no encontrado',
        })
      }
      documentoSolicitado = {
        nombreFisico: documentoExterno?.nombreFisico || '',
      }
    }

    if (!documentoSolicitado) {
      throw new NidoLondrasException({
        codigo: CodigosRespuestaLondraEnum.ERROR_ARCHIVO_NO_DISPONIBLE,
        mensaje: 'Archivo no encontrado',
      })
    }

    const Tipo: { [key in ParamTipoArchivo]: 'documento' | 'adjunto' } = {
      [ParamTipoArchivo.ArchivoPrincipal]: 'documento',
      [ParamTipoArchivo.ArchivoAdjunto]: 'adjunto',
    }
    try {
      await this.documentosStorageServicio.verificarExistenciaArchivoEnStorage(
        documentoSolicitado.nombreFisico,
        Tipo[tipo]
      )
    } catch (err) {
      throw new NidoLondrasException({
        codigo: CodigosRespuestaLondraEnum.ERROR_ARCHIVO_NO_DISPONIBLE,
        mensaje: 'Archivo no encontrado en repositorio de ficheros',
        error: err,
      })
    }
    return documentoSolicitado.nombreFisico
  }

  async obtenerBandejaSolicitudesNido(filtros: FiltroListaHojasRutaNidoDto) {
    const [rows, count] =
      await this.apiExternoNidoLondraRepositorio.listarHojasRutaNido(filtros)

    const hojasRutaProcesadas: RespuestaListaHojasRutaNidoDto[] = rows.map(
      (hr) => {
        return {
          id: hr.id,
          citeHojaRuta: hr.citeHR || '',
          asunto: hr.datosRecibidos['asunto'] || '',
          remitente: hr.remitente || '',
          fechaRemision: dayjs(hr.fechaCreacion).format('DD/MM/YYYY HH:mm:ss'),
          detalle: {
            asignadoA: hr.estaCon?.nombrePersona || '',
            cargo: hr.estaCon?.titulo || '',
            fechaAsignacion: hr.estaCon?.fechaAsignacion
              ? dayjs(hr.estaCon.fechaAsignacion).format('DD/MM/YYYY HH:mm:ss')
              : '',
            proveido: hr.estaCon?.proveido || '',
          },
        }
      }
    )

    const result: [RespuestaListaHojasRutaNidoDto[], number] = [
      hojasRutaProcesadas,
      count,
    ]

    return result
  }
}
