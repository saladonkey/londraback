import { BaseException, ERROR_CODE, LoggerService } from '../../core/logger'
import { AbstractController } from '../dto/abstract-controller.dto'
import { Response } from 'express'
import { ErrorResponseDto } from '../dto/error-response.dto'
import { HttpStatus, PreconditionFailedException } from '@nestjs/common'
import { SuccessResponseNidoDto } from '../dto/success-response.dto'
import {
  CodigosRespuestaLondraEnum,
  InfoCodigosRespuestaLondra,
  NidoLondrasExceptionOptions,
} from '../constants'
import { FileService } from '../lib/file.service'
import { NidoLondrasException } from '../exceptions'
import fs from 'fs'

export class BaseController extends AbstractController {
  protected logger: LoggerService

  constructor() {
    super()
    this.logger = LoggerService.getInstance()
  }

  async successFile(
    res: Response,
    pathFile: string,
    headers?: object
  ): Promise<void> {
    const existFile = await FileService.existFile(pathFile)
    if (!existFile) {
      throw new PreconditionFailedException('Archivo no disponible', {
        cause: `El archivo "${pathFile}" no existe`,
      })
    }
    const hasReadAccess = await FileService.hasAccess(
      pathFile,
      fs.constants.R_OK
    )
    if (!hasReadAccess) {
      throw new PreconditionFailedException('Archivo no disponible', {
        cause: `El archivo "${pathFile}" no tiene permisos de lectura`,
      })
    }

    // NOS ASEGURAMOS QUE NO SE HAYA RESPONDIDO AL CLIENTE
    if (res.headersSent) return

    res.sendFile(
      decodeURIComponent(pathFile),
      { ...(headers ? headers : {}) },
      (err) => {
        if (err) {
          const errorInfo = new BaseException(err, {
            mensaje: 'No se pudo completar el envío del archivo',
            httpStatus: HttpStatus.INTERNAL_SERVER_ERROR,
            codigo: ERROR_CODE.HTTP_EXCEPTION,
            causa: err.toString(),
            metadata: { pathFile },
          })

          const errorResult: ErrorResponseDto = {
            finalizado: false,
            codigo: errorInfo.getHttpStatus(),
            timestamp: Math.floor(Date.now() / 1000),
            mensaje: errorInfo.obtenerMensajeCliente(),
          }

          if (errorInfo.clientInfo) {
            errorResult.datos = errorInfo.clientInfo
          }

          this.logger.error(errorInfo, errorResult)

          // NOS ASEGURAMOS QUE NO SE HAYA RESPONDIDO AL CLIENTE
          if (res.headersSent) return

          res.status(errorResult.codigo).send(errorResult)
          return
        }

        this.logger.info(`Se ha enviado el archivo ${pathFile}`)
      }
    )
  }

  async successFileNido(
    res: Response,
    pathFile: string,
    headers?: object
  ): Promise<void> {
    const existFile = await FileService.existFile(pathFile)
    if (!existFile) {
      throw new NidoLondrasException({
        codigo: CodigosRespuestaLondraEnum.ERROR_ARCHIVO_NO_DISPONIBLE,
        error: `El archivo "${pathFile}" no existe`,
      })
    }
    const hasReadAccess = await FileService.hasAccess(
      pathFile,
      fs.constants.R_OK
    )
    if (!hasReadAccess) {
      throw new NidoLondrasException({
        codigo: CodigosRespuestaLondraEnum.ERROR_ARCHIVO_NO_DISPONIBLE,
        error: `El archivo "${pathFile}" no tiene permisos de lectura`,
      })
    }

    // NOS ASEGURAMOS QUE NO SE HAYA RESPONDIDO AL CLIENTE
    if (res.headersSent) return

    res.sendFile(
      decodeURIComponent(pathFile),
      { ...(headers ? headers : {}) },
      (err) => {
        if (err) {
          const errorInfo = new BaseException(err, {
            mensaje: 'Archivo no disponible',
            httpStatus: HttpStatus.INTERNAL_SERVER_ERROR,
            codigo: ERROR_CODE.HTTP_EXCEPTION,
            causa: `Archivo "${pathFile}"`,
            clientInfo: {
              codigo: CodigosRespuestaLondraEnum.ERROR_ARCHIVO_NO_DISPONIBLE,
            },
          })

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

          this.logger.error(errorInfo, errorResult)

          // NOS ASEGURAMOS QUE NO SE HAYA RESPONDIDO AL CLIENTE
          if (res.headersSent) return

          res.status(codigo).send(errorResult)
          return
        }

        this.logger.info(`Se ha enviado el archivo ${pathFile}`)
      }
    )
  }
}
