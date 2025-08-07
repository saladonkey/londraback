import { BaseService } from '../../../common/base'
import {
  HttpException,
  HttpStatus,
  Injectable,
  RequestTimeoutException,
} from '@nestjs/common'
import { catchError, map, timeout } from 'rxjs/operators'
import { ExternalServiceException } from '../../../common/exceptions'
import { HttpService } from '@nestjs/axios'
import { AxiosRequestConfig } from 'axios'
import { firstValueFrom, throwError, TimeoutError } from 'rxjs'
import { SendMailRequetsParamsType, SendMailResponseType } from './types'
import { BaseException } from '../../logger'

const TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS = Number(
  process.env.MSJ_TIMEOUT_EN_SEGUNDOS || '7'
)

@Injectable()
export class MensajeriaService extends BaseService {
  constructor(private httpService: HttpService) {
    super()
  }

  /**
   * Metodo para enviar sms
   * @param cellphone Numero de celular
   * @param content contenido
   */
  async sendSms(cellphone: string, content: string) {
    try {
      const smsBody = {
        para: [cellphone],
        contenido: content,
      }
      const response = this.httpService
        .post('/sms', smsBody)
        .pipe(map((res) => res.data))

      return await firstValueFrom(response)
    } catch (error) {
      const mensaje = 'Ocurrió un error al enviar el mensaje por SMS'
      throw new ExternalServiceException('MENSAJERÍA:SMS', error, mensaje)
    }
  }

  /**
   * Metodo para enviar correo
   * @param email Correo Electrónico
   * @param subject asunto
   * @param content contenido
   * @param from remitente
   */
  async sendEmail(
    email: string,
    subject: string,
    content: string,
    from: string
  ) {
    if (String(process.env.MSJ_ENVIO_CORREO_HABILITADO) === 'false') {
      return { finalizado: true }
    }
    const method = 'POST'
    const url = '/correo'
    const requestOptions: AxiosRequestConfig<SendMailRequetsParamsType> = {
      method,
      url,
      data: {
        para: [email],
        asunto: subject,
        contenido: content,
        de: from,
      },
    }
    try {
      this.logger.auditInfo(
        'mensajeria',
        `LONDRA -> MENSAJERIA - ${method} ${url}`,
        {
          baseURL: this.httpService.axiosRef.defaults.baseURL,
          requestOptions: {
            ...requestOptions,
            data: {
              ...requestOptions.data,
              contenido: '******',
            },
          },
        }
      )

      await firstValueFrom(
        this.httpService.request<SendMailResponseType>(requestOptions).pipe(
          timeout(TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS * 1000),
          catchError((err) => {
            this.logger.auditError('mensajeria', 'error', {
              error: err.toString(),
            })
            if (err instanceof TimeoutError) {
              const mensaje = `La solicitud está demorando demasiado`
              return throwError(() => new RequestTimeoutException(mensaje))
            }
            return throwError(() => err)
          }),
          map((response) => {
            this.logger.auditInfo(
              'mensajeria',
              `response: ${response.status} ${response.statusText}`,
              { responseBody: response.data }
            )
            return response.data
          })
        )
      )

      return { finalizado: true }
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
          'MENSAJERÍA - CORREO :: La solicitud está demorando demasiado'
        const causa = `Se superó el tiempo máximo de espera (${TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS} seg)`
        this.logger.auditWarn('mensajeria', mensaje, { causa, error })
        const errorInfo = new BaseException(error, {
          mensaje: `MENSAJERÍA - CORREO :: ${mensaje}`,
          httpStatus: HttpStatus.PRECONDITION_FAILED,
        })
        return {
          finalizado: false,
          mensaje: errorInfo.obtenerMensajeCliente(),
          error: errorInfo,
        }
      }

      const causa = error.toString()
      const mensaje = 'Ocurrió un error al enviar el mensaje por E-MAIL'
      const errorInfo = new BaseException(error, {
        mensaje: `MENSAJERÍA - CORREO :: ${mensaje}`,
        httpStatus: HttpStatus.PRECONDITION_FAILED,
      })
      this.logger.auditError('mensajeria', mensaje, { causa, error })
      return {
        finalizado: false,
        mensaje: errorInfo.obtenerMensajeCliente(),
        error: errorInfo,
      }
    }
  }

  /**
   * Metodo para obtener el estado de un sms enviado
   * @param id Identificador de solicitud sms
   */
  async getReportSms(id: string) {
    try {
      const response = this.httpService
        .get(`/sms/reporte/${id}`)
        .pipe(map((res) => res.data))

      return await firstValueFrom(response)
    } catch (error) {
      const mensaje = 'Ocurrió un error al obtener el reporte del SMS'
      throw new ExternalServiceException('MENSAJERÍA:SMS', error, mensaje)
    }
  }

  /**
   * Metodo para obtener el estado de un correo enviado
   * @param id Identificador de solicitud correo
   */
  async getReportEmail(id: string) {
    try {
      const response = this.httpService
        .get(`/correo/reporte/${id}`)
        .pipe(map((res) => res.data))
      return await firstValueFrom(response)
    } catch (error) {
      const mensaje = 'Ocurrió un error al obtener el reporte del E-MAIL'
      throw new ExternalServiceException('MENSAJERÍA:CORREO', error, mensaje)
    }
  }
}
