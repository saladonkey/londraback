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
import {
  DatosBuscarDocumentoType,
  DatosObtenerAdjuntoType,
  DatosObtenerDocumentoType,
  QueryParamsBuscarDocumentoType,
  QueryParamsObtenerDocumentoType,
  RespuestaBuscarDocumentoType,
  RespuestaObtenerDocumentoType,
} from './types'
import { SistemasExternosEnum } from '../../../common/constants'
import { armarIdDocumentoExterno } from '../../../application/componentes/referencia-externa/utilitarios'
import { AxiosRequestConfig } from 'axios'

const TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS = Number(
  process.env.PLANTILLAS_TIMEOUT_EN_SEGUNDOS || '7'
)

const SERVICIO_PLANTILLAS_HABILITADO =
  String(process.env.PLANTILLAS_ENABLED) === 'true'

@Injectable()
export class PlantillasService extends BaseService {
  constructor(private http: HttpService) {
    super()
  }

  static estaHabilitado() {
    return SERVICIO_PLANTILLAS_HABILITADO
  }

  async buscarDocumento(
    queryParams: QueryParamsBuscarDocumentoType
  ): Promise<DatosBuscarDocumentoType | null> {
    const method = 'GET'
    const url = encodeURI('SrvVerificarDocumentoPlantilla')
    try {
      const requestConfig: AxiosRequestConfig = {
        url,
        method,
        params: queryParams,
      }

      this.logger.auditInfo(
        'plantillas',
        `LONDRA -> PLANTILLAS - ${method} ${url}`,
        {
          baseURL: this.http.axiosRef.defaults.baseURL,
          requestConfig,
        }
      )

      const respuesta = await firstValueFrom<RespuestaBuscarDocumentoType>(
        this.http.request(requestConfig).pipe(
          timeout(TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS * 1000),
          catchError((err) => {
            this.logger.auditError('plantillas', 'error', {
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
              'plantillas',
              `response: ${response.status} ${response.statusText}`,
              { responseBody: response.data }
            )
            return response.data
          })
        )
      )

      const datosDocumento: DatosBuscarDocumentoType = {
        id: String(respuesta.datos.id),
        cite: queryParams.cite,
        asunto: respuesta.datos.asunto,
        fecha: respuesta.datos.fecha,
        idDocumentoExterno: `${SistemasExternosEnum.PLANTILLAS}-${respuesta.datos.id}`,
      }
      return datosDocumento
    } catch (error) {
      const httpStatus =
        error instanceof HttpException
          ? error.getStatus()
          : error.response?.status

      // POSIBLEMENTE EL ERROR SEA QUE NO EXISTE EL DOCUMENTO (status = 404)
      if (error.response && httpStatus === HttpStatus.NOT_FOUND) {
        const mensaje = 'El documento solicitado no existe'
        this.logger.auditWarn('plantillas', mensaje, {
          status: httpStatus,
          data: error.response.data,
        })
        return null
      }

      // ES POSIBLE QUE EXISTA UN TIMEOUT
      // Se envía un error de tipo 412 porque el front al recibir un error de tipo 408 intenta hacer
      // otra petición y puede ocasionar comportamientos inesperados.
      if (httpStatus === HttpStatus.REQUEST_TIMEOUT) {
        const mensaje =
          'PLANTILLAS - BUSCAR DOCUMENTO :: La solicitud está demorando demasiado'
        const causa = `Se superó el tiempo máximo de espera (${TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS} seg)`
        this.logger.auditWarn('plantillas', mensaje, { mensaje, causa, error })
        return null
      }

      // PARA CUALQUIER OTRO TIPO DE ERROR
      const mensaje = 'Ocurrió un error al buscar el documento'
      const causa = error.toString()
      this.logger.auditError('plantillas', mensaje, { mensaje, causa, error })
      return null
    }
  }

  async obtenerDatosDocumento(
    queryParams: QueryParamsObtenerDocumentoType
  ): Promise<{ docInfo: DatosObtenerDocumentoType | null; error?: string }> {
    const method = 'get'
    const url = encodeURI('SrvObtenerDocumentoPlantillas')
    try {
      const requestConfig: AxiosRequestConfig = {
        url,
        method,
        params: queryParams,
      }

      this.logger.auditInfo(
        'plantillas',
        `LONDRA -> PLANTILLAS - ${method} ${url}`,
        {
          baseURL: this.http.axiosRef.defaults.baseURL,
          requestConfig,
        }
      )

      const respuesta = await firstValueFrom<RespuestaObtenerDocumentoType>(
        this.http.request(requestConfig).pipe(
          timeout(TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS * 1000),
          catchError((err) => {
            this.logger.auditError('plantillas', 'error', {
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
              'plantillas',
              `response: ${response.status} ${response.statusText}`,
              {
                responseBody: {
                  ...response.data,
                  datos: {
                    ...response.data.datos,
                    base64: '******',
                  },
                },
              }
            )
            return response.data
          })
        )
      )

      const datosDocumento: DatosObtenerDocumentoType = respuesta.datos
      return {
        docInfo: {
          ...datosDocumento,
          referencias: datosDocumento.referencias.map((ref) => {
            return {
              ...ref,
              id: String(ref.id),
              idDocumentoExterno: armarIdDocumentoExterno(
                ref.id,
                SistemasExternosEnum.PLANTILLAS
              ),
            }
          }),
          referenciasExternas: datosDocumento.referenciasExternas.map((ref) => {
            return {
              ...ref,
              id: String(ref.id),
              idDocumentoExterno: String(ref.id),
            }
          }),
        },
      }
    } catch (error) {
      const httpStatus =
        error instanceof HttpException
          ? error.getStatus()
          : error.response?.status

      // POSIBLEMENTE EL ERROR SEA QUE NO EXISTE EL DOCUMENTO (status = 404)
      if (error.response && httpStatus === HttpStatus.NOT_FOUND) {
        const mensaje = 'El documento solicitado no existe'
        this.logger.auditWarn('plantillas', mensaje, {
          status: httpStatus,
          data: error.response.data,
        })
        return {
          docInfo: null,
          error:
            error.response.data.mensaje ||
            'El documento consultado no se encontró',
        }
      }

      // ES POSIBLE QUE EXISTA UN TIMEOUT
      // Se envía un error de tipo 412 porque el front al recibir un error de tipo 408 intenta hacer
      // otra petición y puede ocasionar comportamientos inesperados.
      if (httpStatus === HttpStatus.REQUEST_TIMEOUT) {
        const mensaje =
          'PLANTILLAS - BUSCAR DOCUMENTO :: La solicitud está demorando demasiado'
        const causa = `Se superó el tiempo máximo de espera (${TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS} seg)`
        this.logger.auditWarn('plantillas', mensaje, { mensaje, causa, error })
        return {
          docInfo: null,
          error: mensaje,
        }
      }

      // PARA CUALQUIER OTRO TIPO DE ERROR
      const mensaje =
        'PLANTILLAS - BUSCAR DOCUMENTO :: Ocurrió un error interno'
      const causa = error.toString()
      this.logger.auditError('plantillas', mensaje, { mensaje, causa, error })
      return {
        docInfo: null,
        error: mensaje,
      }
    }
  }

  async obtenerArchivoAdjunto(
    idAdjuntoPlantillas: string,
    ciAuditoria: string
  ): Promise<{ base64: string | null; error?: string }> {
    const method = 'get'
    const url = encodeURI('SrvObtenerAdjuntoDocumentoPantillas')
    try {
      const requestConfig: AxiosRequestConfig = {
        url,
        method,
        params: { id: idAdjuntoPlantillas, ci: ciAuditoria },
      }

      this.logger.auditInfo(
        'plantillas',
        `LONDRA -> PLANTILLAS - ${method} ${url}`,
        {
          baseURL: this.http.axiosRef.defaults.baseURL,
          requestConfig,
        }
      )

      const respuesta = await firstValueFrom<RespuestaObtenerDocumentoType>(
        this.http.request(requestConfig).pipe(
          timeout(TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS * 1000),
          catchError((err) => {
            this.logger.auditError('plantillas', 'error', {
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
              'plantillas',
              `response: ${response.status} ${response.statusText}`,
              {
                responseBody: {
                  ...response.data,
                  datos: {
                    ...response.data.datos,
                    base64: '******',
                  },
                },
              }
            )
            return response.data
          })
        )
      )

      const datosAdjunto: DatosObtenerAdjuntoType = respuesta.datos
      return { base64: datosAdjunto.base64 }
    } catch (error) {
      const httpStatus =
        error instanceof HttpException
          ? error.getStatus()
          : error.response?.status

      // POSIBLEMENTE EL ERROR SEA QUE NO EXISTE EL DOCUMENTO (status = 404)
      if (error.response && httpStatus === HttpStatus.NOT_FOUND) {
        const mensaje = 'El archivo solicitado no existe'
        this.logger.auditWarn('plantillas', mensaje, {
          status: httpStatus,
          data: error.response.data,
        })
        return {
          base64: null,
          error:
            error.response.data.mensaje ||
            'El archivo adjunto solicitado no se encontró',
        }
      }

      // ES POSIBLE QUE EXISTA UN TIMEOUT
      // Se envía un error de tipo 412 porque el front al recibir un error de tipo 408 intenta hacer
      // otra petición y puede ocasionar comportamientos inesperados.
      if (httpStatus === HttpStatus.REQUEST_TIMEOUT) {
        const mensaje =
          'PLANTILLAS - OBTENER ADJUNTO :: La solicitud está demorando demasiado'
        const causa = `Se superó el tiempo máximo de espera (${TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS} seg)`
        this.logger.auditWarn('plantillas', mensaje, { causa, error })
        return {
          base64: null,
          error: mensaje,
        }
      }

      // PARA CUALQUIER OTRO TIPO DE ERROR
      const mensaje = 'PLANTILLAS - OBTENER ADJUNTO :: Ocurrió un error interno'
      const causa = error.toString()
      this.logger.auditError('plantillas', mensaje, { causa, error })
      return {
        base64: null,
        error: mensaje,
      }
    }
  }
}
