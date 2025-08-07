import {
  CallHandler,
  ExecutionContext,
  HttpStatus,
  Injectable,
  NestInterceptor,
  SetMetadata,
} from '@nestjs/common'
import { Observable, TimeoutError } from 'rxjs'
import { catchError, tap, timeout } from 'rxjs/operators'
import { throwError } from 'rxjs'
import { BaseException, LoggerService, Metadata } from '../../core/logger'
import { Request, Response } from 'express'
import { Reflector } from '@nestjs/core'

const logger = LoggerService.getInstance()

const TIEMPO_ESPERA_POR_DEFECTO = Number(
  process.env.REQUEST_TIMEOUT_IN_SECONDS || '30'
)

// DECORADOR PARA PERSONALIZAR EL TIEMPO MÁXIMO DE ESPERA PARA UN SERVICIO EN ESPECÍFICO
export const SetRequestTimeout = (tiempoMaximoEsperaEnSegundos: number) => {
  return SetMetadata('tiempoMaximoEspera', tiempoMaximoEsperaEnSegundos)
}

// DECORADOR PARA OMITIR EL REGISTRO DEL LOG DE BITÁCORA PARA UN SERVICIO EN ESPECÍFICO
export const OmitirLogBitacora = () => SetMetadata('omitirLogBitacora', true)

@Injectable()
export class AppInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>() as
      | Request
      | undefined

    const response = context.switchToHttp().getResponse<Response>() as
      | Response
      | undefined

    const tiempoEspera =
      this.reflector.get<number>('tiempoMaximoEspera', context.getHandler()) ||
      TIEMPO_ESPERA_POR_DEFECTO

    const omitirLogBitacora = this.reflector.get<boolean>(
      'omitirLogBitacora',
      context.getHandler()
    )

    return next.handle().pipe(
      timeout(tiempoEspera * 1000),
      catchError((err) => {
        // Se envía un error de tipo 412 porque el front al recibir un error de tipo 408 intenta hacer
        // otra petición y puede ocasionar comportamientos inesperados.
        if (err instanceof TimeoutError) {
          const mensaje = 'La solicitud está demorando demasiado'
          const causa = `Se superó el tiempo máximo de espera (${tiempoEspera} seg)`
          return throwError(() => {
            return new BaseException(err, {
              mensaje,
              causa,
              httpStatus: HttpStatus.PRECONDITION_FAILED,
            })
          })
        }
        return throwError(() => err)
      }),
      tap((data) => {
        // REGISTRO DE LA BITÁCORA
        const registrarBitacora =
          !omitirLogBitacora &&
          request &&
          ['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)

        if (registrarBitacora) {
          const className = context.getClass().name
          const handlerName = context.getHandler().name
          const methodPath = `${className}.${handlerName}`

          const metadata: Metadata = {}
          if (request.user) {
            metadata.usuarioAuditoria = {
              id: request.user.id,
              rol: request.user.rol,
              participante: request.user.participante,
            }
          }
          if (Object.keys(request.query || {}).length > 0) {
            metadata.query = request.query
          }
          if (Object.keys(request.params || {}).length > 0) {
            metadata.params = request.params
          }
          if (Object.keys(request.body || {}).length > 0) {
            metadata.body = request.body
          }
          if (typeof data === 'object' && data && !('statusCode' in data)) {
            metadata.resultado = data
          }

          logger.audit('bitacora', {
            mensaje: methodPath,
            metadata,
            consoleOptions: {
              disabled: true,
            },
          })
        }

        // REGISTRO DEL LOG DE RESPUESTA DEL SERVICIO
        const metadata: Metadata = {
          status: response?.statusCode,
          elapsedTimeMs: request ? Date.now() - Number(request.startTime) : 0,
          method: request?.method,
          url: request ? String(request.originalUrl).split('?')[0] : undefined,
        }
        if (LoggerService.isDebugEnabled()) {
          metadata.data =
            typeof data === 'object' && data && !('statusCode' in data)
              ? data
              : undefined
        }
        logger.audit('response', {
          metadata,
          mensaje: `status: ${metadata.status}`,
          consoleOptions: {
            mensaje: `${metadata.method} ${metadata.url} {status} {elapsedTimeMs} {data}`,
          },
        })
      })
    )
  }
}
