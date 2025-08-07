import { BaseService } from '../../../common/base'
import {
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
  RequestTimeoutException,
} from '@nestjs/common'
import { catchError, map, timeout } from 'rxjs/operators'
import { HttpService } from '@nestjs/axios'
import { AxiosRequestConfig } from 'axios'
import { firstValueFrom, throwError, TimeoutError } from 'rxjs'
import { VerificarIdentidadUsuarioDto } from '../../usuario/dto/verificar-usuario-ciudadania.dto'
import { RespuestaVerificarCiudadanoType } from './types'
import { BaseException } from '../../logger'
import { TipoDocumento } from '../../../common/constants'

const TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS = Number(
  process.env.IOP_CIUDADANIA_TIMEOUT_EN_SEGUNDOS || '7'
)

@Injectable()
export class CiudadaniaService extends BaseService {
  constructor(private http: HttpService) {
    super()
  }

  async verificarDatos(datosPersona: VerificarIdentidadUsuarioDto) {
    try {
      const method = 'POST'
      const url = '/contrastacion'
      const requestOptions: AxiosRequestConfig<unknown> = {
        method,
        url,
        data: {
          datos: [this.armarDatosPersona(datosPersona)],
        },
      }
      this.logger.auditInfo(
        'ciudadania',
        `LONDRA -> CIUDADANIA - ${method} ${url}`,
        {
          baseURL: this.http.axiosRef.defaults.baseURL,
          requestOptions,
        }
      )
      const respuesta = await firstValueFrom<RespuestaVerificarCiudadanoType>(
        this.http.request(requestOptions).pipe(
          timeout(TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS * 1000),
          catchError((err) => {
            this.logger.auditError('ciudadania', 'error', {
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
              'ciudadania',
              `response: ${response.status} ${response.statusText}`,
              { responseBody: response.data }
            )
            return response.data
          })
        )
      )
      return respuesta
    } catch (error) {
      const httpStatus =
        error instanceof HttpException
          ? error.getStatus()
          : error.response?.status

      // POSIBLEMENTE EL ERROR SEA QUE NO EXISTE LA PERSONA (status = 412)
      if (error.response && httpStatus === HttpStatus.PRECONDITION_FAILED) {
        const mensaje =
          'Los datos introducidos no corresponden a una persona registrada en Ciudadanía Digital, revisa y vuelve a intentar.'
        const causa = 'status = 412'
        this.logger.auditWarn('ciudadania', mensaje, { causa, error })
        throw new NotFoundException(mensaje)
      }

      // ES POSIBLE QUE EXISTA UN TIMEOUT
      // Se envía un error de tipo 412 porque el front al recibir un error de tipo 408 intenta hacer
      // otra petición y puede ocasionar comportamientos inesperados.
      if (httpStatus === HttpStatus.REQUEST_TIMEOUT) {
        const mensaje =
          'CIUDADANÍA - VERIFICACIÓN DATOS. La solicitud está demorando demasiado'
        const causa = `Se superó el tiempo máximo de espera (${TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS} seg)`
        this.logger.auditWarn('ciudadania', mensaje, { causa, error })
        throw new BaseException(error, {
          mensaje,
          causa,
          httpStatus: HttpStatus.PRECONDITION_FAILED,
        })
      }

      // PARA CUALQUIER OTRO TIPO DE ERROR
      const causa = error.toString()
      const mensaje = 'Ocurrió un error al obtener los datos de la persona'
      this.logger.auditError('ciudadania', mensaje, { causa, error })
      throw new BaseException(error, {
        mensaje: `CIUDADANÍA - VERIFICACIÓN DATOS :: ${mensaje}`,
        httpStatus: HttpStatus.PRECONDITION_FAILED,
        metadata: { datosPersona },
      })
    }
  }

  armarDatosPersona(datosPersona: VerificarIdentidadUsuarioDto) {
    if (datosPersona.nroDocumento.includes('-')) {
      const documento = datosPersona.nroDocumento.split('-')
      return {
        tipoDocumento:
          datosPersona.tipoDocumento &&
          datosPersona.tipoDocumento === TipoDocumento.CIE
            ? 1
            : 0,
        numeroDocumento: documento.shift(),
        complemento: documento.pop(),
      }
    }
    return {
      tipoDocumento:
        datosPersona.tipoDocumento &&
        datosPersona.tipoDocumento === TipoDocumento.CIE
          ? 1
          : 0,
      numeroDocumento: datosPersona.nroDocumento,
    }
  }
}
