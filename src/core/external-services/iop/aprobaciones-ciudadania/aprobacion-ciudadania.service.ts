import { HttpService } from '@nestjs/axios'
import {
  HttpException,
  HttpStatus,
  Injectable,
  PreconditionFailedException,
  RequestTimeoutException,
} from '@nestjs/common'

import {
  catchError,
  firstValueFrom,
  map,
  throwError,
  timeout,
  TimeoutError,
} from 'rxjs'
import {
  IAprobacionRequest,
  IAprobacionVerificar,
  IAprobacionVerificarTransaccion,
  ISolicitudMultiple,
  RespuestaEstadoServicioType,
} from './types'
import { BaseService } from '../../../../common/base'
import { BaseException } from '../../../logger'
import { AxiosRequestConfig } from 'axios'

const TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS = Number(
  process.env.IOP_APROBACIONES_TIMEOUT_EN_SEGUNDOS || '7'
)

@Injectable()
export class AprobacionCiudadaniaService extends BaseService {
  constructor(private httpService: HttpService) {
    super()
  }

  async verificarEstado() {
    const method = 'GET'
    const url = '/api/estado'
    try {
      const requestOptions: AxiosRequestConfig<unknown> = {
        method,
        url,
      }

      this.logger.auditInfo(
        'aprob_cd',
        `LONDRA -> APROBACIONES - ${method} ${url}`,
        {
          baseURL: this.httpService.axiosRef.defaults.baseURL,
          requestOptions,
        }
      )

      const resultado = await firstValueFrom<RespuestaEstadoServicioType>(
        this.httpService.request(requestOptions).pipe(
          timeout(TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS * 1000),
          catchError((err) => {
            this.logger.auditError('aprob_cd', 'error', {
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
              'aprob_cd',
              `response: ${response.status} ${response.statusText}`,
              { responseBody: response.data }
            )
            return response.data
          })
        )
      )
      if (!resultado) {
        throw new PreconditionFailedException(
          'Error al recuperar datos del servicio'
        )
      }

      return resultado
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
          'APROBACIONES - VERIFICA ESTADO :: La solicitud está demorando demasiado'
        const causa = `Se superó el tiempo máximo de espera (${TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS} seg)`
        this.logger.auditWarn('aprob_cd', mensaje, { causa, error })
        throw new BaseException(error, {
          mensaje,
          causa,
          httpStatus: HttpStatus.PRECONDITION_FAILED,
        })
      }

      // PARA CUALQUIER OTRO TIPO DE ERROR
      const causa = error.toString()
      const mensaje = 'No existe conexión con el servicio del Aprobador.'
      this.logger.auditError('aprob_cd', mensaje, { causa, error })
      throw new BaseException(error, {
        mensaje: `APROBACIONES - VERIFICA ESTADO :: ${mensaje}`,
        httpStatus: HttpStatus.PRECONDITION_FAILED,
      })
    }
  }

  async solicitar(datos: IAprobacionRequest) {
    await this.verificarEstado()
    const method = 'POST'
    const url = '/api/solicitudes'
    try {
      const requestOptions: AxiosRequestConfig<IAprobacionRequest> = {
        method,
        url,
        data: datos,
      }

      this.logger.auditInfo(
        'aprob_cd',
        `LONDRA -> APROBACIONES - ${method} ${url}`,
        {
          baseURL: this.httpService.axiosRef.defaults.baseURL,
          requestOptions: {
            ...requestOptions,
            data: {
              ...requestOptions.data,
              documento: '******',
            },
          },
        }
      )

      const respuesta = await firstValueFrom(
        this.httpService.request(requestOptions).pipe(
          timeout(TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS * 1000),
          catchError((err) => {
            this.logger.auditError('aprob_cd', 'error', {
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
              'aprob_cd',
              `response: ${response.status} ${response.statusText}`,
              { responseBody: response.data }
            )
            return response.data
          })
        )
      )

      const resultado = respuesta.datos
      if (!resultado) {
        throw new PreconditionFailedException(
          'Error al recuperar datos del servicio'
        )
      }
      return resultado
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
          'APROBACIONES - SOLICITUD :: La solicitud está demorando demasiado'
        const causa = `Se superó el tiempo máximo de espera (${TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS} seg)`
        this.logger.auditWarn('aprob_cd', mensaje, { causa, error })
        throw new BaseException(error, {
          mensaje,
          causa,
          httpStatus: HttpStatus.PRECONDITION_FAILED,
        })
      }

      // PARA CUALQUIER OTRO TIPO DE ERROR
      const causa = error.toString()
      const mensaje =
        'Ocurrió un error al solicitar la aprobación por Ciudadanía Digital'
      this.logger.auditError('aprob_cd', mensaje, { causa, error })
      throw new BaseException(error, {
        mensaje: `APROBACIONES - SOLICITUD :: ${mensaje}`,
        httpStatus: HttpStatus.PRECONDITION_FAILED,
      })
    }
  }

  async solicitarMultiple(
    datos: ISolicitudMultiple
  ): Promise<{ link: string }> {
    await this.verificarEstado()
    try {
      const method = 'POST'
      const url = '/api/solicitudes/multiples'
      const requestOptions: AxiosRequestConfig<ISolicitudMultiple> = {
        method,
        url,
        data: datos,
      }

      this.logger.auditInfo(
        'aprob_cd',
        `LONDRA -> APROBACIONES - ${method} ${url}`,
        {
          baseURL: this.httpService.axiosRef.defaults.baseURL,
          requestOptions: {
            ...requestOptions,
            data: {
              ...requestOptions.data,
              documentos: requestOptions.data?.documentos.map((doc) => ({
                ...doc,
                documento: '******',
              })),
              accessToken: '******',
            },
          },
        }
      )

      const respuesta = await firstValueFrom(
        this.httpService.request(requestOptions).pipe(
          timeout(TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS * 1000),
          catchError((err) => {
            this.logger.auditError('aprob_cd', 'error', {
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
              'aprob_cd',
              `response: ${response.status} ${response.statusText}`,
              { responseBody: response.data }
            )
            return response.data
          })
        )
      )

      const resultado = respuesta.datos

      if (!resultado) {
        return Promise.reject(Error('Error al recuperar datos del servicio'))
      }

      return resultado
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
          'APROBACIONES - SOLICITUD MÚLTIPLE :: La solicitud está demorando demasiado'
        const causa = `Se superó el tiempo máximo de espera (${TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS} seg)`
        this.logger.auditWarn('aprob_cd', mensaje, { causa, error })
        throw new BaseException(error, {
          mensaje,
          causa,
          httpStatus: HttpStatus.PRECONDITION_FAILED,
        })
      }

      const causa = error.toString()
      const mensaje = 'Ocurrió un error al solicitar aprobación multiple'
      this.logger.auditError('aprob_cd', mensaje, { causa, error })
      throw new BaseException(error, {
        mensaje: `APROBACIONES - SOLICITUD MÚLTIPLE :: ${mensaje}`,
        httpStatus: HttpStatus.PRECONDITION_FAILED,
      })
    }
  }

  async verificarDocumento(datos: IAprobacionVerificar) {
    const method = 'POST'
    const url = '/api/documentos/verificar'
    try {
      const requestOptions: AxiosRequestConfig<IAprobacionVerificar> = {
        method,
        url,
        data: datos,
      }
      this.logger.auditInfo(
        'aprob_cd',
        `LONDRA -> APROBACIONES - ${method} ${url}`,
        {
          baseURL: this.httpService.axiosRef.defaults.baseURL,
          requestOptions: {
            ...requestOptions.data,
            archivo: '******',
          },
        }
      )

      const respuesta = await firstValueFrom<any>(
        this.httpService.request(requestOptions).pipe(
          timeout(TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS * 1000),
          catchError((err) => {
            this.logger.auditError('aprob_cd', 'error', {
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
              'aprob_cd',
              `response: ${response.status} ${response.statusText}`,
              { responseBody: response.data }
            )
            return response.data
          })
        )
      )

      const resultado = respuesta.datos
      if (!resultado) {
        throw new PreconditionFailedException(
          'Error al recuperar datos del servicio'
        )
      }

      return resultado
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
          'APROBACIONES - VERIFICAR DOCUMENTO :: La solicitud está demorando demasiado'
        const causa = `Se superó el tiempo máximo de espera (${TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS} seg)`
        this.logger.auditWarn('aprob_cd', mensaje, { causa, error })
        throw new BaseException(error, {
          mensaje,
          causa,
          httpStatus: HttpStatus.PRECONDITION_FAILED,
        })
      }

      // PARA CUALQUIER OTRO TIPO DE ERROR
      const causa = error.toString()
      const mensaje = 'Ocurrió un error al verificar el documento'
      this.logger.auditError('aprob_cd', mensaje, { causa, error })
      throw new BaseException(error, {
        mensaje: `APROBACIONES - VERIFICAR DOCUMENTO :: ${mensaje}`,
        httpStatus: HttpStatus.PRECONDITION_FAILED,
      })
    }
  }

  async verificarAprobacion(datos: IAprobacionVerificarTransaccion) {
    await this.verificarEstado()
    try {
      const method = 'POST'
      const url = `/api/documento/verificar/${datos.codigoOperacion}`

      const requestOptions: AxiosRequestConfig<IAprobacionVerificarTransaccion> =
        {
          method,
          url,
          data: datos,
        }

      this.logger.auditInfo(
        'aprob_cd',
        `LONDRA -> APROBACIONES - ${method} ${url}`,
        {
          baseURL: this.httpService.axiosRef.defaults.baseURL,
          requestOptions: {
            ...requestOptions,
            data: {
              ...requestOptions.data,
              archivo: '******',
            },
          },
        }
      )

      const resultado = await firstValueFrom(
        this.httpService.request(requestOptions).pipe(
          timeout(TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS * 1000),
          catchError((err) => {
            this.logger.auditError('aprob_cd', 'error', {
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
              'aprob_cd',
              `response: ${response.status} ${response.statusText}`,
              { responseBody: response.data }
            )
            return response.data
          })
        )
      )

      const data = resultado?.datos //as IRespuestaVerificar
      const mensaje = data.verificacionCorrecta ? data.mensajeInfo : data.error
      const registros = data.verificacionCorrecta ? data.registros : []

      return { mensaje, registros }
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
          'APROBACIONES - VERIFICAR APROBACIÓN :: La solicitud está demorando demasiado'
        const causa = `Se superó el tiempo máximo de espera (${TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS} seg)`
        this.logger.auditWarn('aprob_cd', mensaje, { causa, error })
        throw new BaseException(error, {
          mensaje,
          causa,
          httpStatus: HttpStatus.PRECONDITION_FAILED,
        })
      }

      const causa = error.toString()
      const mensaje = 'Ocurrió un error al verificar aprobacion'
      this.logger.auditError('aprob_cd', mensaje, { causa, error })
      throw new BaseException(error, {
        mensaje: `APROBACIONES - VERIFICAR APROBACIÓN :: ${mensaje}`,
        httpStatus: HttpStatus.PRECONDITION_FAILED,
      })
    }
  }
}
