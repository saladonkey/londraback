import { BaseService } from '../../../common/base'
import {
  HttpException,
  HttpStatus,
  Injectable,
  RequestTimeoutException,
} from '@nestjs/common'
import { catchError, map, timeout } from 'rxjs/operators'
import { HttpService } from '@nestjs/axios'
import { AxiosRequestConfig } from 'axios'
import { firstValueFrom, throwError, TimeoutError } from 'rxjs'
import { BaseException } from '../../logger'
import { GenerarPdfResultado } from './types'
import { FileService } from '../../../common/lib/file.service'
import path from 'path'
import { STORAGE_NFS_PATH_TEMPORAL } from '../../../common/constants'

const TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS = Number(
  process.env.REPORTEADOR_TIMEOUT_EN_SEGUNDOS || '7'
)

@Injectable()
export class ReporteadorService extends BaseService {
  constructor(private httpService: HttpService) {
    super()
  }

  /**
   * Recibe un base64 y lo guarda en un archivo
   * @param base64Data Base 64 del archivo
   * @param rutaGuardar Ruta donde se va a guardar el archivo generado
   * @param nombreArchivo Nombre del archivo físico a guardar
   * @returns Retorna el nombre del archivo generado
   */
  async guardarArchivo(
    base64Data: string,
    rutaGuardar: string | undefined,
    nombreArchivo: string
  ) {
    const pdfTemplatePath = path.resolve(STORAGE_NFS_PATH_TEMPORAL, 'pdf')
    const rutaArchivo = rutaGuardar
      ? path.resolve(rutaGuardar, nombreArchivo)
      : path.resolve(pdfTemplatePath, nombreArchivo)

    // Aseguramos de que el directorio exista
    await FileService.createDir(pdfTemplatePath)

    // Elimina encabezado si existe (por ejemplo: 'data:application/pdf;base64,')
    const matches = base64Data.match(/^data:application\/pdf;base64,(.+)$/)
    const cleanedBase64 = matches ? matches[1] : base64Data

    // Convierte el base64 a binario (Buffer)
    const pdfBuffer = Buffer.from(cleanedBase64, 'base64')

    // Guarda el PDF como archivo
    await FileService.writeFile(rutaArchivo, pdfBuffer)

    return rutaArchivo
  }

  async enviarParaGenerarPDF(
    template: string,
    cabecera: string | undefined,
    footer: string | undefined,
    margins: {
      marginLeft: number
      marginRight: number
      marginTop: number
      marginBottom: number
    },
    orientacion: 'Portrait' | 'Landscape',
    nombreArchivo: string,
    pageSize?: 'A4' | 'A3' | 'A5' | 'Legal' | 'Letter' | 'Tabloid',
    rutaGuardar?: string,
    marcaDeAgua?: boolean
  ) {
    const method = 'POST'
    const url = '/plantilla'

    const cabeceraTxt = cabecera ? await FileService.readFile(cabecera) : ''
    const footerTxt = footer ? await FileService.readFile(footer) : ''
    const datosEnvio = {
      plantilla: 'londra',
      datos: { datos: template },
      ...(cabecera && { header: { header: cabeceraTxt } }),
      ...(footer && { footer: { footer: footerTxt } }),
      opciones: {
        orientation: orientacion,
        pageSize: pageSize,
        marginLeft: `${margins.marginLeft}cm`,
        marginRight: `${margins.marginRight}cm`,
        marginTop: `${margins.marginTop}cm`,
        marginBottom: `${margins.marginBottom}cm`,
        imageQuality: 100,
        headerSpacing: cabecera ? 8 : 0,
        footerSpacing: footer ? 8 : 0,
        enableLocalFileAccess: true,
        noStopSlowScripts: true,
        disableJavascript: true,
        runScript: ['--disable-javascript'],
        printMediaType: true,
        customHeaderPropagation: true,
        customHeader: [['x-backendl-key', process.env.IMAGENES_HTML_KEY]],
      },
      wkWaterMark: marcaDeAgua
        ? {
            x: 130, // Posición en el eje x (opcional, valor por defecto 130)
            y: 170, // Posición en el eje y (opcional, valor por defecto 170)
            size: 90, // Tamaño de la fuente (opcional, valor por defecto 90)
            text: 'BORRADOR', // Texto de la marca de agua (obligatorio, sin valor por defecto)
            opacity: 0.5, // Opacidad de la marca de agua de 0 a 1 (opcional, valor por defecto 1)
          }
        : undefined,
    }

    const requestOptions: AxiosRequestConfig<typeof datosEnvio> = {
      method,
      url,
      data: datosEnvio,
    }
    try {
      this.logger.auditInfo(
        'reporteador',
        `LONDRA -> REPORTEADOR - ${method} ${url}`,
        {
          baseURL: this.httpService.axiosRef.defaults.baseURL,
          requestOptions: {
            ...requestOptions,
            data: {
              ...requestOptions.data,
              datos: '******',
              ...(requestOptions.data?.header && { header: '******' }),
              ...(requestOptions.data?.footer && { footer: '******' }),
            },
          },
          rutaGuardar,
        }
      )

      const t1 = Date.now()
      const resultado = await firstValueFrom(
        this.httpService.request<GenerarPdfResultado>(requestOptions).pipe(
          timeout(TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS * 1000),
          catchError((err) => {
            const t2 = Date.now()
            this.logger.auditError('reporteador', 'error', {
              elapsedTime: `${(t2 - t1) / 1000} seg.`,
              error: err.toString(),
            })
            if (err instanceof TimeoutError) {
              const mensaje = `La solicitud está demorando demasiado`
              return throwError(() => new RequestTimeoutException(mensaje))
            }
            return throwError(() => err)
          }),
          map((response) => {
            const t2 = Date.now()
            this.logger.auditInfo(
              'reporteador',
              `response: ${response.status} ${response.statusText}`,
              {
                elapsedTime: `${(t2 - t1) / 1000} seg.`,
                responseBody: {
                  ...response.data,
                  base64: '******',
                },
              }
            )
            return response.data
          })
        )
      )

      const archivoGuardado = await this.guardarArchivo(
        resultado.base64,
        rutaGuardar,
        nombreArchivo
      )

      return archivoGuardado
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
          'REPORTEADOR - GENERAR PDF :: La solicitud está demorando demasiado'
        const causa = `Se superó el tiempo máximo de espera (${TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS} seg)`
        this.logger.auditWarn('reporteador', mensaje, { causa, error })
        throw new BaseException(error, {
          mensaje,
          causa,
          httpStatus: HttpStatus.PRECONDITION_FAILED,
        })
      }

      const causa = error.toString()
      const mensaje = 'Ocurrió un error generar un PDF'
      this.logger.auditError('reporteador', mensaje, { causa, error })
      throw new BaseException(error, {
        mensaje: `REPORTEADOR - GENERAR PDF :: ${mensaje}`,
        httpStatus: HttpStatus.PRECONDITION_FAILED,
      })
    }
  }
}
