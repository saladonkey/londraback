import { BaseException, AuditOptions } from '../../core/logger'
import { ArgumentsHost, Catch, HttpStatus } from '@nestjs/common'
import { Request, Response } from 'express'
import { BaseExceptionFilter } from '../base'
import { SuccessResponseNidoDto } from '../dto/success-response.dto'
import {
  CodigosRespuestaLondraEnum,
  InfoCodigosRespuestaLondra,
  InfoCodigosRespuestaNido,
  NidoLondrasExceptionOptions,
} from '../constants'

@Catch()
export class NidoLondrasExceptionFilter extends BaseExceptionFilter {
  constructor() {
    super()
  }

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp()
    const response = ctx.getResponse<Response>()
    const request = ctx.getRequest<Request>()

    const errorRequest = {
      method: request.method,
      originalUrl: request.originalUrl,
      headers: request.headers,
      params: request.params,
      query: request.query,
      body: request.body,
      user: request.user,
    }

    const errorInfo = this.armarErrorNido(exception)
    const codigo = HttpStatus.OK
    const opcionesNidoException =
      errorInfo.clientInfo as NidoLondrasExceptionOptions

    const errorResult: SuccessResponseNidoDto<unknown> = {
      codigoRespuesta: opcionesNidoException.codigo,
      mensaje: InfoCodigosRespuestaLondra[opcionesNidoException.codigo],
    }
    if (opcionesNidoException.mensaje) {
      errorResult.datos = { error: opcionesNidoException.mensaje }
    }

    this.logger.error(errorInfo, errorRequest, errorResult)

    const method = request.method
    const url = request.originalUrl.split('?')[0]
    const auditOptions: AuditOptions = {
      metadata: {
        status: codigo,
        elapsedTimeMs: Date.now() - Number(request.startTime),
        method,
        url,
      },
      consoleOptions: {
        mensaje: `${method} ${url} {status} {elapsedTimeMs}`,
      },
    }
    errorResult.codigoRespuesta === CodigosRespuestaLondraEnum.ERROR_INTERNO
      ? this.logger.auditError('response', auditOptions)
      : this.logger.auditWarn('response', auditOptions)

    // NOS ASEGURAMOS QUE NO SE HAYA RESPONDIDO AL CLIENTE
    if (response.headersSent) return

    response.status(codigo).json(errorResult)
  }

  private armarErrorNido(exception: unknown) {
    const errorInfo = new BaseException(exception)
    if (
      errorInfo.clientInfo &&
      typeof errorInfo.clientInfo === 'object' &&
      'erroresValidacion' in errorInfo.clientInfo
    ) {
      const codigoError = CodigosRespuestaLondraEnum.ERROR_VALIDACION
      const detalleError = InfoCodigosRespuestaNido[codigoError]
      return new BaseException(undefined, {
        mensaje: detalleError, // mensaje
        causa: errorInfo.causa,
        httpStatus: HttpStatus.BAD_REQUEST,
        clientInfo: {
          errorNidoLondras: true,
          codigo: codigoError, // codigoRespuesta
          mensaje: errorInfo.causa, // datos.error
        },
      })
    }

    if (
      !(
        errorInfo.clientInfo &&
        typeof errorInfo.clientInfo === 'object' &&
        'errorNidoLondras' in errorInfo.clientInfo &&
        errorInfo.clientInfo.errorNidoLondras
      )
    ) {
      const codigoError = CodigosRespuestaLondraEnum.ERROR_INTERNO
      const detalleError = InfoCodigosRespuestaNido[codigoError]
      return new BaseException(errorInfo, {
        mensaje: detalleError, // mensaje
        causa: errorInfo.causa,
        httpStatus: HttpStatus.INTERNAL_SERVER_ERROR,
        clientInfo: {
          errorNidoLondras: true,
          codigo: codigoError, // codigoRespuesta
          mensaje: errorInfo.obtenerMensajeCliente(), // datos.error
        },
      })
    }

    return errorInfo
  }
}
