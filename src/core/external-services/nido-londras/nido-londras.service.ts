import {
  HttpException,
  HttpStatus,
  Injectable,
  PreconditionFailedException,
  RequestTimeoutException,
} from '@nestjs/common'
import { HttpService } from '@nestjs/axios'
import { BaseService } from '../../../common/base'
import {
  catchError,
  firstValueFrom,
  map,
  throwError,
  timeout,
  TimeoutError,
} from 'rxjs'
import { BaseException } from '../../logger'
import path from 'path'
import {
  EnviarSolicitudNidoType,
  RespuestaNidoEnviarSolicitudType,
  RespuestaNidoListaEntidadesType,
  RespuestaNidoType,
  TipoDescargaArchivo,
} from './types'
import { createWriteStream } from 'fs'
import {
  CodigosRespuestaNidoEnum,
  InfoCodigosRespuestaNido,
  STORAGE_NFS_PATH_TEMPORAL,
} from '../../../common/constants'
import { verificarTipoArchivo } from '../../../application/storage/utils/subir-archivo.utils'
import { UploadExtension } from '../../../application/storage/constant'
import * as mime from 'mime-types'
import { FileService } from '../../../common/lib/file.service'
import { OrigenUploadFile } from '../../../application/storage/dto/subir-archivos.dto'
import { UtilService } from '../../../common/lib/util.service'
import { AxiosRequestConfig } from 'axios'

const TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS = Number(
  process.env.NIDO_LONDRAS_TIMEOUT_EN_SEGUNDOS || '7'
)

const TIEMPO_MAXIMO_ESPERA_DESCARGA_EN_SEGUNDOS = Number('300')

@Injectable()
export class NidoLondrasService extends BaseService {
  constructor(private http: HttpService) {
    super()
  }

  async verificaEstado() {
    const method = 'GET'
    const url = '/estado'

    try {
      const requestConfig: AxiosRequestConfig = {
        url,
        method,
      }
      this.logger.auditInfo(
        'nido_londras',
        `LONDRA -> NIDO - ${method} ${url}`,
        {
          baseURL: this.http.axiosRef.defaults.baseURL,
          requestConfig,
        }
      )
      await firstValueFrom(
        this.http.request(requestConfig).pipe(
          timeout(TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS * 1000),
          catchError((err) => {
            this.logger.auditError('nido_londras', 'error', {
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
              'nido_londras',
              `response: ${response.status} ${response.statusText}`,
              {
                responseBody: response.data,
              }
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
          'NIDO LONDRAS - ESTADO SERVICIO :: La solicitud está demorando demasiado'
        const causa = `Se superó el tiempo máximo de espera (${TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS} seg)`
        this.logger.auditWarn('nido_londras', mensaje, { causa, error })
        const errorInfo = new BaseException(error, {
          mensaje,
          causa,
        })
        return {
          finalizado: false,
          mensaje: errorInfo.obtenerMensajeCliente(),
          error: errorInfo,
        }
      }

      // PARA CUALQUIER OTRO TIPO DE ERROR
      const causa = error.toString()
      const mensaje = `NIDO LONDRAS - ESTADO SERVICIO :: ${
        error?.response?.data?.mensaje ??
        'Ocurrió un error al verificar el estado del servicio'
      }`
      const errorInfo = new BaseException(error, {
        mensaje,
        httpStatus: HttpStatus.PRECONDITION_FAILED,
      })
      this.logger.auditError('nido_londras', mensaje, { causa, error })
      return {
        finalizado: false,
        mensaje: errorInfo.obtenerMensajeCliente(),
        error: errorInfo,
      }
    }
  }

  async listarEntidades(id?: string) {
    const method = 'GET'
    const url = '/correspondencia/lista-entidades'

    try {
      const requestConfig: AxiosRequestConfig = {
        url,
        method,
        params: { ...(id ? { id } : {}) },
      }
      this.logger.auditInfo(
        'nido_londras',
        `LONDRA -> NIDO - ${method} ${url}`,
        {
          baseURL: this.http.axiosRef.defaults.baseURL,
          requestConfig,
        }
      )
      const respuesta = await firstValueFrom<RespuestaNidoListaEntidadesType>(
        this.http.request(requestConfig).pipe(
          timeout(TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS * 1000),
          catchError((err) => {
            this.logger.auditError('nido_londras', 'error', {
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
              'nido_londras',
              `response: ${response.status} ${response.statusText}`,
              {
                responseBody: {
                  ...response.data,
                  datos: '******',
                },
              }
            )
            if (
              response.data.codigoRespuesta !==
              CodigosRespuestaNidoEnum.CONSULTA_EXITOSA
            ) {
              const mensaje =
                InfoCodigosRespuestaNido[response.data.codigoRespuesta] ||
                'Código de respuesta inválido'
              throw new PreconditionFailedException(mensaje)
            }
            return response.data
          })
        )
      )
      return respuesta.datos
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
          'NIDO LONDRAS - RECUPERACIÓN ENTIDADES :: La solicitud está demorando demasiado'
        const causa = `Se superó el tiempo máximo de espera (${TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS} seg)`
        this.logger.auditWarn('nido_londras', mensaje, { causa, error })
        throw new BaseException(error, {
          mensaje,
          causa,
          httpStatus: HttpStatus.PRECONDITION_FAILED,
        })
      }

      // PARA CUALQUIER OTRO TIPO DE ERROR
      const causa = error.toString()
      const mensaje =
        error?.response?.data?.mensaje ??
        'Ocurrió un error al sincronizar las entidades'
      this.logger.auditError('nido_londras', mensaje, { causa, error })
      throw new BaseException(error, {
        mensaje: `NIDO LONDRAS - RECUPERACIÓN ENTIDADES :: ${mensaje}`,
        httpStatus: HttpStatus.PRECONDITION_FAILED,
      })
    }
  }

  async enviarSolicitud(
    datos: EnviarSolicitudNidoType
  ): Promise<RespuestaNidoEnviarSolicitudType> {
    const method = 'POST'
    const url = '/correspondencia/envio'

    try {
      const requestConfig: AxiosRequestConfig = {
        url,
        method,
        data: datos,
      }
      this.logger.auditInfo(
        'nido_londras',
        `LONDRA -> NIDO - ${method} ${url}`,
        {
          baseURL: this.http.axiosRef.defaults.baseURL,
          requestConfig,
        }
      )
      const respuesta = await firstValueFrom<RespuestaNidoEnviarSolicitudType>(
        this.http.request(requestConfig).pipe(
          timeout(TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS * 1000),
          catchError((err) => {
            this.logger.auditError('nido_londras', 'error', {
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
              'nido_londras',
              `response: ${response.status} ${response.statusText}`,
              {
                responseBody: response.data,
              }
            )
            const codigoRespuestaValido = [
              CodigosRespuestaNidoEnum.SOLICITUD_ENVIADA,
              CodigosRespuestaNidoEnum.SOLICITUD_ENVIADA_Y_ENTREGADA,
            ].includes(response.data.codigoRespuesta)
            if (!codigoRespuestaValido) {
              const mensaje =
                InfoCodigosRespuestaNido[response.data.codigoRespuesta] ||
                'Código de respuesta inválido'
              return {
                codigoRespuesta: response.data.codigoRespuesta,
                mensaje: mensaje,
              }
            }
            return response.data
          })
        )
      )
      return respuesta
    } catch (error) {
      this.logger.error(error)
      const httpStatus =
        error instanceof HttpException
          ? error.getStatus()
          : error.response?.status

      if (httpStatus === HttpStatus.REQUEST_TIMEOUT) {
        const mensaje =
          'NIDO LONDRAS - ENVIAR SOLICITUD :: La solicitud está demorando demasiado'
        const causa = `Se superó el tiempo máximo de espera (${TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS} seg)`
        this.logger.auditWarn('nido_londras', mensaje, { causa, error })
        return {
          codigoRespuesta: CodigosRespuestaNidoEnum.ERROR_TIMEOUT,
          mensaje:
            InfoCodigosRespuestaNido[CodigosRespuestaNidoEnum.ERROR_TIMEOUT],
        }
      }

      // PARA CUALQUIER OTRO TIPO DE ERROR
      const causa = error.toString()
      const mensaje =
        'Ocurrió un error al enviar la solicitud a la entidad externa'
      this.logger.auditError('nido_londras', mensaje, { causa, error })
      return {
        codigoRespuesta: CodigosRespuestaNidoEnum.ERROR_INTERNO,
        mensaje:
          InfoCodigosRespuestaNido[CodigosRespuestaNidoEnum.ERROR_INTERNO],
      }
    }
  }

  async descargarArchivo(datos: {
    idTransaccion: string
    hash: string
    tipo: TipoDescargaArchivo
    carpetaDestino: string
    nombreFisico: string
  }): Promise<{ error: string | null }> {
    const { idTransaccion, hash, tipo, carpetaDestino, nombreFisico } = datos
    const method = 'GET'
    const url = '/correspondencia/archivo'
    try {
      const requestConfig: AxiosRequestConfig = {
        url,
        method,
        params: { idTransaccion, hash, tipo },
        responseType: 'stream',
      }
      this.logger.auditInfo(
        'nido_londras',
        `LONDRA -> NIDO - ${method} ${url}`,
        {
          baseURL: this.http.axiosRef.defaults.baseURL,
          requestConfig,
        }
      )
      const respuesta = await firstValueFrom(
        this.http.request(requestConfig).pipe(
          timeout(TIEMPO_MAXIMO_ESPERA_DESCARGA_EN_SEGUNDOS * 1000),
          catchError((err) => {
            this.logger.auditError('nido_londras', 'error', {
              error: err.toString(),
            })
            if (err instanceof TimeoutError) {
              const mensaje = `La solicitud está demorando demasiado`
              return throwError(() => new RequestTimeoutException(mensaje))
            }
            return throwError(() => err)
          })
        )
      )

      if (respuesta.headers['content-type'].includes('application/pdf')) {
        // Guardar el archivo en el sistema de archivos como un stream
        const carpetaDestinoTemp = STORAGE_NFS_PATH_TEMPORAL

        const rutaArchivoTemp = path.resolve(
          carpetaDestinoTemp,
          UploadExtension.PDF,
          nombreFisico
        )

        await new Promise((resolve, reject) => {
          const writer = createWriteStream(rutaArchivoTemp)
          respuesta.data.pipe(writer)
          writer.on('error', (err) => {
            this.logger.auditError('nido_londras', 'writer.on(error)', {
              err,
            })
            reject(err)
          })
          writer.on('finish', () => {
            this.logger.auditInfo('nido_londras', 'writer.on(finish)', {
              msg: `Archvo guardado en ${rutaArchivoTemp}`,
            })
            resolve(1)
          })
        })
        const mensajeErrorDentroArchivo =
          await this.extraerMensajeError(rutaArchivoTemp)

        if (mensajeErrorDentroArchivo) {
          this.logger.auditError('nido_londras', mensajeErrorDentroArchivo)
          return { error: mensajeErrorDentroArchivo }
        }

        const mimetype = mime.lookup(rutaArchivoTemp)
        if (!mimetype) {
          const mensaje =
            InfoCodigosRespuestaNido[
              CodigosRespuestaNidoEnum.ERROR_ARCHIVO_INVALIDO
            ]
          this.logger.auditError('nido_londras', mensaje, {
            error: 'El archivo no tiene un mimetype válido',
          })
          return { error: mensaje }
        }
        const fileSize =
          (await FileService.stat(rutaArchivoTemp).then(
            (stats) => stats.size
          )) || 0

        const validacion = await verificarTipoArchivo(
          {
            originalname: nombreFisico,
            mimetype: mimetype,
            path: rutaArchivoTemp,
            size: fileSize,
          },
          undefined,
          OrigenUploadFile.NIDO_LONDRAS,
          UploadExtension.PDF
        )

        if (!validacion.tamanioValido) {
          const mensaje =
            InfoCodigosRespuestaNido[
              CodigosRespuestaNidoEnum.ERROR_ARCHIVO_INVALIDO
            ]
          this.logger.auditError('nido_londras', mensaje, { error: validacion })
          return { error: mensaje }
        }

        if (!validacion.formatoValido) {
          const mensaje =
            InfoCodigosRespuestaNido[
              CodigosRespuestaNidoEnum.ERROR_ARCHIVO_NO_DISPONIBLE
            ]
          this.logger.auditError('nido_londras', mensaje, { error: validacion })
          return { error: mensaje }
        }

        // MOVEMOS EL ARCHIVO A LA CARPETA FINAL
        const rutaArchivo = path.resolve(carpetaDestino, nombreFisico)
        await FileService.rename(rutaArchivoTemp, rutaArchivo)

        const mensaje = 'Archivo descargado con éxito'
        this.logger.auditInfo('nido_londras', mensaje)
        return { error: null }
      }

      const respuestaTextoPlano = Buffer.concat(
        respuesta.data._readableState.buffer
      ).toString()

      if (respuesta.headers['content-type'].includes('application/json')) {
        const respuestaJson = JSON.parse(respuestaTextoPlano)
        const mensaje = respuestaJson.mensaje || 'Error al descargar el archivo'
        this.logger.auditError('nido_londras', mensaje, {
          respuestaTextoPlano,
        })
        return { error: mensaje }
      }

      const mensaje =
        'NIDO LONDRAS - DESCARGA ARCHIVO :: Ocurrió un error al descargar el archivo'
      this.logger.auditError('nido_londras', mensaje, {
        respuestaTextoPlano,
      })
      return { error: mensaje }
    } catch (error) {
      const httpStatus =
        error instanceof HttpException
          ? error.getStatus()
          : error.response?.status

      // ES POSIBLE QUE EXISTA UN TIMEOUT
      // Se envía un error de tipo 412 porque el front al recibir un error de tipo 408 intenta hacer
      // otra petición y puede ocasionar comportamientos inesperados.
      if (httpStatus === HttpStatus.REQUEST_TIMEOUT) {
        const causa = `Se superó el tiempo máximo de espera (${TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS} seg)`
        const mensaje =
          'NIDO LONDRAS - DESCARGA ARCHIVO. La solicitud está demorando demasiado'
        this.logger.auditWarn('nido_londras', mensaje, { causa, error })
        return { error: mensaje }
      }

      // PARA CUALQUIER OTRO TIPO DE ERROR
      const causa = error.toString()
      const mensaje =
        'NIDO LONDRAS - DESCARGA ARCHIVO :: Ocurrió un error al descargar el archivo'
      this.logger.auditError('nido_londras', mensaje, { causa, error })
      return { error: mensaje }
    }
  }

  async extraerMensajeError(rutaArchivoTemp: string): Promise<string | null> {
    let datosJson: RespuestaNidoType<unknown> | null = null

    try {
      const stat = await FileService.stat(rutaArchivoTemp)
      if (stat.size > UtilService.convertMBtoBytes(2)) {
        return null
      }
      const fileContent = await FileService.readFile(rutaArchivoTemp)
      datosJson = JSON.parse(fileContent)
    } catch (error) {
      /* empty */
    }
    if (
      datosJson &&
      typeof datosJson === 'object' &&
      'codigoRespuesta' in datosJson &&
      'mensaje' in datosJson
    ) {
      const mensaje = datosJson.mensaje
      this.logger.error(mensaje, { datosJson })
      this.logger.auditError('nido_londras', mensaje, { datosJson })
      const errorNido = InfoCodigosRespuestaNido[datosJson.codigoRespuesta]
      if (!errorNido) {
        throw new Error(
          `Código de error inválido: ${datosJson.codigoRespuesta}`
        )
      }
      return errorNido
    }
    return null
  }
}
