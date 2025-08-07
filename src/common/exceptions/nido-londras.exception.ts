import { HttpStatus } from '@nestjs/common'
import { BaseException } from '../../core/logger'
import {
  CodigosRespuestaLondraEnum,
  InfoCodigosRespuestaNido,
  NidoLondrasExceptionOptions,
} from '../constants'

export class NidoLondrasException extends BaseException {
  constructor(opciones: NidoLondrasExceptionOptions) {
    const detalleError = InfoCodigosRespuestaNido[opciones.codigo]
    super(opciones.error, {
      mensaje: detalleError,
      causa: opciones.mensaje,
      httpStatus:
        opciones.codigo === CodigosRespuestaLondraEnum.ERROR_INTERNO
          ? HttpStatus.INTERNAL_SERVER_ERROR
          : HttpStatus.BAD_REQUEST,
      clientInfo: {
        errorNidoLondras: true,
        codigo: opciones.codigo, // codigoRespuesta
        mensaje: opciones.mensaje, // datos.error
      },
      metadata: opciones.metadata,
    })
  }
}
