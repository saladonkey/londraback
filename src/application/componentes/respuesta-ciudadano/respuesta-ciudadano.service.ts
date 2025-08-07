import { Inject, Injectable, PreconditionFailedException } from '@nestjs/common'
import { BaseService } from '../../../common/base'
import { HojaRutaRepository } from '../../correspondencia/hojas-ruta/repository'
import { Messages } from '../../../common/constants/response-messages'
import {
  CamposRequeridosRespuestaCiudadano,
  ConfiguracionRespuestaCiudadanoType,
  ItemRespuestaCiudadanoType,
  RespuestaCiudadanoType,
  ValorRespuestaCiudadanoType,
} from './types'
import { ParamTipoParticipanteHR } from '../../../common/constants/parametro.enum'
import { OrigenHojaRuta } from '../../correspondencia/hojas-ruta/constant'
import { DatosPlantillaDocumentoDto } from '../../correspondencia/documentos/dto'
import { EntityManager } from 'typeorm'
import { DatoJSON } from '../../admin/plantillas/constant'
import { EtiquetaComponente } from '../index'
import { RespuestaSolicitudRepository } from '../../correspondencia/hojas-ruta/repository/respuesta-solicitud.repository'
import { FileService } from '../../../common/lib/file.service'
import { UtilService } from '../../../common/lib/util.service'
import { STORAGE_NFS_PATH_DOCUMENTOS } from '../../../common/constants'

@Injectable()
export class RespuestaCiudadanoService extends BaseService {
  constructor(
    @Inject(HojaRutaRepository)
    private hojaRutaRepositorio: HojaRutaRepository,
    @Inject(RespuestaSolicitudRepository)
    private respuestaSolicitudRepositorio: RespuestaSolicitudRepository
  ) {
    super()
  }

  async listarCiudadanosRespuesta(idHojaRuta: string) {
    const ciudadanosParaResponder: ItemRespuestaCiudadanoType[] = []
    if (idHojaRuta === '0') return ciudadanosParaResponder

    const hojaRuta =
      await this.hojaRutaRepositorio.buscarPropietariosHojaRutaConAsociaciones(
        idHojaRuta
      )

    if (!hojaRuta) {
      throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_FOUND)
    }

    if (hojaRuta.origen !== OrigenHojaRuta.EXTERNO_DIGITAL) {
      return ciudadanosParaResponder
    }

    if (
      hojaRuta.datosSolicitante.idUsuario &&
      hojaRuta.datosSolicitante.idTipoParticipante &&
      hojaRuta.datosSolicitante.tipoParticipante
    ) {
      ciudadanosParaResponder.push({
        idUsuario: hojaRuta.datosSolicitante.idUsuario,
        idTipoParticipante: hojaRuta.datosSolicitante.idTipoParticipante,
        nombre: hojaRuta.datosSolicitante.nombrePersona,
        tipoParticipante: hojaRuta.datosSolicitante.tipoParticipante,
        titulo:
          hojaRuta.datosSolicitante.tipoParticipante === 'USUARIO'
            ? 'Ciudadano'
            : hojaRuta.datosSolicitante.titulo,
        idSolicitud: hojaRuta.id,
        citeHojaRuta: hojaRuta.cite.cite,
      })
    }

    if (hojaRuta.agrupacionHRList) {
      for (const agrupacion of hojaRuta.agrupacionHRList) {
        const solicitanteHRAgrupada =
          agrupacion.hojaRutaFinalizada.datosSolicitante

        if (
          !solicitanteHRAgrupada.idUsuario ||
          !solicitanteHRAgrupada.idTipoParticipante ||
          !solicitanteHRAgrupada.tipoParticipante
        )
          continue

        ciudadanosParaResponder.push({
          idUsuario: solicitanteHRAgrupada.idUsuario,
          idTipoParticipante: solicitanteHRAgrupada.idTipoParticipante,
          nombre: solicitanteHRAgrupada.nombrePersona,
          tipoParticipante: solicitanteHRAgrupada.tipoParticipante,
          titulo:
            solicitanteHRAgrupada.tipoParticipante ===
            ParamTipoParticipanteHR.USUARIO
              ? 'Ciudadano'
              : solicitanteHRAgrupada.titulo,
          idSolicitud: agrupacion.hojaRutaFinalizada.id,
          citeHojaRuta: agrupacion.hojaRutaFinalizada.cite.cite,
        })
      }
    }

    return ciudadanosParaResponder
  }

  async marcarDocumentoComoRespuestaAlCiudadano(
    documento: {
      idHojaRuta: string
      plantilla: DatosPlantillaDocumentoDto
      id: string
      datos: {
        clave: string
        valor: DatoJSON
      }[]
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const componenteRespuestaCiudadano = documento.plantilla.componentes.find(
      (comp) =>
        comp.componente.etiqueta === EtiquetaComponente.respuestaCiudadano
    )

    if (!componenteRespuestaCiudadano) {
      return
    }

    const valorRespuestaCiudadano: ValorRespuestaCiudadanoType =
      documento.datos.find(
        (dato) =>
          dato.clave ===
          `${componenteRespuestaCiudadano.componente.etiqueta}_${componenteRespuestaCiudadano.posicion}`
      )?.valor.valor as ValorRespuestaCiudadanoType

    if (!valorRespuestaCiudadano.responderCiudadano) {
      this.logger.info(
        'Documento aprobado con el componente de respuesta al ciudadano deshabilitado.'
      )
      return
    }

    const hojaRuta = await this.hojaRutaRepositorio.buscarPorId(
      valorRespuestaCiudadano.items[0].idSolicitud
    )
    if (!hojaRuta) {
      this.logger.info(
        'No se pudo encontrara la hoja de ruta para responder al ciudadano.',
        valorRespuestaCiudadano.items[0]
      )
      throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_FOUND)
    }

    // REGISTRAMOS LA RESPUESTA AL CIUDADANO
    await this.respuestaSolicitudRepositorio.crear(
      {
        idDocumento: documento.id,
        idHojaRuta: hojaRuta.id,
      },
      usuarioAuditoria,
      transaction
    )
  }

  async armarValorRespuestaCiudadano(
    datos: ValorRespuestaCiudadanoType,
    hojaRuta: {
      origen: OrigenHojaRuta
    },
    config: ConfiguracionRespuestaCiudadanoType,
    componenteRestrictivo: boolean
  ) {
    if (
      hojaRuta.origen !== OrigenHojaRuta.EXTERNO_DIGITAL &&
      config.requerido
    ) {
      throw new PreconditionFailedException(
        'No se puede crear el documento en una hoja de ruta que no sea externo digital, ya que el campo "Responder solicitud externa" es requerido.'
      )
    }

    if (
      (!datos || !datos.items) &&
      !componenteRestrictivo &&
      !config.requerido
    ) {
      return {
        items: [],
        responderCiudadano: config.requerido,
      }
    }

    const valorRespuestaCiudadano: ValorRespuestaCiudadanoType = {
      items: datos.items,
      responderCiudadano: datos.responderCiudadano,
    }

    if (!config.requerido && !datos.responderCiudadano) {
      valorRespuestaCiudadano.items = []
      return valorRespuestaCiudadano
    }

    // VERIFICAMOS SI EL COMPONENTE ES REQUERIDO
    if (
      componenteRestrictivo &&
      config.requerido &&
      (!datos.items.length || datos.items.length === 0)
    ) {
      throw new PreconditionFailedException(
        'El componente de respuesta al ciudadano es requerido.'
      )
    }

    if (
      componenteRestrictivo &&
      datos.responderCiudadano &&
      (!datos.items.length || datos.items.length === 0)
    ) {
      throw new PreconditionFailedException(
        'El componente de respuesta al ciudadano es requerido.'
      )
    }

    // VERIFICAMOS QUE LOS CAMPOS REQUERIDOS ESTÉN PRESENTES
    if (datos.items && datos.items.length > 0) {
      datos.items?.map((item) => {
        const camposPresentes = CamposRequeridosRespuestaCiudadano.every(
          (campo) => Object.keys(item).includes(campo)
        )
        if (!camposPresentes) {
          throw new PreconditionFailedException(
            'Existen errores de validación en el componente de respuesta al ciudadano.',
            {
              cause: `Algunos campos no se encuentran presentes.
Campos requeridos : ${CamposRequeridosRespuestaCiudadano.join(', ')}
Campos presentes  : ${Object.keys(item).join(', ')}`,
            }
          )
        }
      })
    }

    // SOLO SE PUEDE ENVIAR LA RESPUESTA A UN USUARIO
    if (datos.items.length > 1) {
      throw new PreconditionFailedException(
        'Solo se debe seleccionar a un usuario para la respuesta.'
      )
    }

    if (componenteRestrictivo) {
      const hojaRuta = await this.hojaRutaRepositorio.buscarPorId(
        valorRespuestaCiudadano.items[0].idSolicitud
      )
      if (!hojaRuta) {
        throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_FOUND)
      }
      const itemCiudadano = valorRespuestaCiudadano.items[0]
      const usuarioSolicitud =
        hojaRuta.datosSolicitante.idUsuario === itemCiudadano.idUsuario &&
        hojaRuta.datosSolicitante.idTipoParticipante ===
          itemCiudadano.idTipoParticipante

      if (!usuarioSolicitud) {
        throw new PreconditionFailedException(
          'El ciudadano seleccionado no corresponde con el solicitante de la hoja de ruta.'
        )
      }
    }

    return valorRespuestaCiudadano
  }

  async obtenerRespuestaSolicitud(idHojaRuta: string) {
    const respuestas =
      await this.respuestaSolicitudRepositorio.obtenerRespuestaSolicitud(
        idHojaRuta
      )

    const respuestasSolicitud: RespuestaCiudadanoType[] = []
    for (const respuesta of respuestas) {
      if (!respuesta.documento.archivoGenerado) continue

      // OBTENEMOS EL TAMAÑO DEL ARCHIVO
      const pathArchivo = UtilService.armarURLSegura(
        STORAGE_NFS_PATH_DOCUMENTOS,
        respuesta.documento.archivoGenerado.nombreFisico
      )

      const sizeFile = await UtilService.obtenerTamanioArchivo(pathArchivo)

      respuestasSolicitud.push({
        id: respuesta.documento.archivoGenerado?.id,
        nombre: respuesta.documento.archivoGenerado?.nombreFisico || '',
        tamanioBytes: sizeFile,
        tipo: 'application/pdf',
        fechaRespuesta: UtilService.formatoFecha(respuesta.fechaCreacion),
        url: `${FileService.getUrlCompleta(respuesta.documento.archivoGenerado?.nombreFisico, 'archivo')}`,
      })
    }

    return respuestasSolicitud
  }
}
