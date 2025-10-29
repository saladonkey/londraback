import {
  HttpException,
  HttpStatus,
  Injectable,
  RequestTimeoutException,
} from '@nestjs/common'
import { AxiosRequestConfig } from 'axios'
import { catchError, map, timeout } from 'rxjs/operators'
import { HttpService } from '@nestjs/axios'
import { firstValueFrom, throwError, TimeoutError } from 'rxjs'
import { BaseService } from '../../../common/base'
import { DatosEntidadType, RespuestaListaEntidadesType } from './types'
import { BaseException } from '../../logger'

const TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS = Number(
  process.env.IOP_ENTIDADES_TIMEOUT_EN_SEGUNDOS || '7'
)

@Injectable()
export class IopEntidadesService extends BaseService {
  constructor(private http: HttpService) {
    super()
  }

  async listarEntidades(): Promise<DatosEntidadType[]> {
    const method = 'GET'
    const url = '/publico/entidades'
    try {
      const requestOptions: AxiosRequestConfig<unknown> = {
        method,
        url,
      }

      this.logger.auditInfo('gobbo', `LONDRA -> GOBBO - ${method} ${url}`, {
        baseURL: this.http.axiosRef.defaults.baseURL,
        requestOptions,
      })

      const respuesta = await firstValueFrom<RespuestaListaEntidadesType>(
        this.http.request(requestOptions).pipe(
          timeout(TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS * 1000),
          catchError((err) => {
            this.logger.auditError('gobbo', 'error', {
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
              'gobbo',
              `response: ${response.status} ${response.statusText}`,
              {
                responseBody: {
                  ...response.data,
                  datos: '******',
                },
              }
            )
            return response.data
          })
        )
      )

      const listaEntidades: DatosEntidadType[] = respuesta.datos.map(
        (item) => ({
          id_entidad: item.id_entidad,
          denominacion: item.denominacion,
          sigla: item.sigla,
        })
      )

      return listaEntidades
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
          'GOB.BO - RECUPERACIÓN ENTIDADES :: La solicitud está demorando demasiado'
        const causa = `Se superó el tiempo máximo de espera (${TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS} seg)`
        this.logger.auditWarn('gobbo', mensaje, { causa, error })
        throw new BaseException(error, {
          mensaje,
          causa,
          httpStatus: HttpStatus.PRECONDITION_FAILED,
        })
      }

      // PARA CUALQUIER OTRO TIPO DE ERROR
      const causa = error.toString()
      const mensaje = 'Ocurrió un error al listar las entidades'
      this.logger.auditError('gobbo', mensaje, { causa, error })
      throw new BaseException(error, {
        mensaje: `GOB.BO - RECUPERACIÓN ENTIDADES :: ${mensaje}`,
        httpStatus: HttpStatus.PRECONDITION_FAILED,
      })
    }
  }
}
