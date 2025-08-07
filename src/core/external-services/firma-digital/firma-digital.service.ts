import { BaseService } from '../../../common/base'
import {
  HttpException,
  HttpStatus,
  Injectable,
  RequestTimeoutException,
} from '@nestjs/common'
import { catchError, map, timeout } from 'rxjs/operators'
import { HttpService } from '@nestjs/axios'
import { firstValueFrom, throwError, TimeoutError } from 'rxjs'
import { AxiosRequestConfig } from 'axios'
import { BaseException } from 'src/core/logger'

const TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS = Number('300') // 5 min

@Injectable()
export class FirmaDigitalService extends BaseService {
  constructor(private httpService: HttpService) {
    super()
  }
  async validarFirma(base64: string) {
    try {
      const method = 'POST'
      const url = '/validar'
      const requestOptions: AxiosRequestConfig<{ base64: string }> = {
        method,
        url,
        data: { base64 },
      }

      this.logger.auditInfo(
        'firma_digital',
        `LONDRA -> FIRMA_DIGITAL - ${method} ${url}`,
        {
          baseURL: this.httpService.axiosRef.defaults.baseURL,
          requestOptions: {
            ...requestOptions.data,
            base64: '******',
          },
        }
      )

      const respuesta = await firstValueFrom(
        this.httpService.request(requestOptions).pipe(
          timeout(TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS * 1000),
          catchError((err) => {
            this.logger.auditError('firma_digital', 'error', {
              error: err.toString(),
            })
            if (err instanceof TimeoutError) {
              const mensaje = `La solicitud está demorando demasiado`
              return throwError(() => new RequestTimeoutException(mensaje))
            }
            return throwError(() => err)
          }),
          map((res) => {
            this.logger.auditInfo(
              'firma_digital',
              `response: ${res.status} ${res.statusText}`,
              { responseBody: res.data }
            )
            return res.data
          })
        )
      )

      return respuesta
    } catch (error) {
      const httpStatus =
        error instanceof HttpException
          ? error.getStatus()
          : error.response?.status

      // ES POSIBLE QUE EXISTA UN TIMEOUT
      // Se envía un error de tipo 412 porque el front al recibir un error de tipo 408 intenta hacer
      // otra petición y puede ocasionar comportamientos inesperados.
      if (httpStatus === HttpStatus.REQUEST_TIMEOUT) {
        const mensaje =
          'FIRMA DIGITAL - VALIDAR :: La solicitud está demorando demasiado'
        const causa = `Se superó el tiempo máximo de espera (${TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS} seg)`
        this.logger.auditWarn('firma_digital', mensaje, { causa, error })
        throw new BaseException(error, {
          mensaje,
          causa,
          httpStatus: HttpStatus.PRECONDITION_FAILED,
        })
      }

      // PARA CUALQUIER OTRO TIPO DE ERROR
      const causa = error.toString()
      const mensaje = 'Ocurrió un error al validar la firma digital'
      this.logger.auditError('firma_digital', mensaje, { causa, error })
      throw new BaseException(error, {
        mensaje: `FIRMA DIGITAL - VALIDAR :: ${mensaje}`,
        httpStatus: HttpStatus.PRECONDITION_FAILED,
      })
    }
  }
}
