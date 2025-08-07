import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  Post,
  PreconditionFailedException,
  Req,
  Res,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common'
import { StorageService } from '../service'
import { JwtAuthGuard } from '../../../core/authentication/guards/jwt-auth.guard'
import { CasbinGuard } from '../../../core/authorization/guards/casbin.guard'
import { BaseController } from '../../../common/base'
import { Request, Response } from 'express'
import { FilesInterceptor } from '@nestjs/platform-express'
import { diskStorage } from 'multer'
import {
  csvFileFilter,
  jpegFileFilter,
  nombreArchivoUID,
  pdfFilter,
  pngFileFilter,
  rutaStorageArchivo,
} from '../utils/subir-archivo.utils'
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger'
import { cantidadMaximaArchivos, UploadExtension } from '../constant'
import { ApiDocSuccess } from '../../../common/decorators/apidoc.decorator'
import path, { extname } from 'path'
import { SubirArchivosDto } from '../dto'
import {
  STORAGE_NFS_PATH_FOTO_PERFIL,
  STORAGE_NFS_PATH_IMAGE_HTML,
  STORAGE_NFS_PATH_LOGO_ENTIDAD,
  STORAGE_NFS_PATH_TEMPORAL,
} from '../../../common/constants'
import { FileSizeInterceptor } from '../constant/file-size.interceptor'
import { AppInterceptor, SetRequestTimeout } from '../../../common/interceptors'
import { LoggerService } from '../../../core/logger'
import { CustomAuthGuard } from '../../../core/authentication/guards/custom-auth.guard'
import { FileService } from '../../../common/lib/file.service'
import { FileMosparoInterceptor } from '../constant/file-mosparo.interceptor'

const logger = LoggerService.getInstance()

const TIEMPO_MAXIMO_ESPERA = Number(
  process.env.REQUEST_TIMEOUT_TO_UPLOAD_FILES_IN_SECONDS || '300' // 5min
)

@Controller('storage')
@ApiTags('Storage')
export class StorageController extends BaseController {
  constructor(private storageServicio: StorageService) {
    super()
  }

  @ApiOperation({ summary: 'API subir un archivo' })
  @ApiBearerAuth()
  @SetRequestTimeout(TIEMPO_MAXIMO_ESPERA)
  @UseGuards(JwtAuthGuard, CasbinGuard)
  @Post('/upload/:tipo')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    AppInterceptor,
    FileMosparoInterceptor,
    FileSizeInterceptor, //cambiamos el mensaje de tamanio máximo de archivos
    FilesInterceptor('archivos', cantidadMaximaArchivos, {
      storage: diskStorage({
        destination: rutaStorageArchivo,
        filename: nombreArchivoUID,
      }),

      fileFilter: (req, file, callback) => {
        logger.auditInfo('storage', `Subir archivo...`, {
          usuario: req.user.id,
          fileName: file.originalname,
          mimeType: file.mimetype,
        })
        const tipo: UploadExtension = req.params.tipo
        switch (tipo) {
          case 'pdf':
            pdfFilter(req, file, callback)
            break
          case 'png':
            pngFileFilter(req, file, callback)
            break
          case 'jpeg':
          case 'jpg':
            jpegFileFilter(req, file, callback)
            break
          case 'csv':
            csvFileFilter(req, file, callback)
            break
          default:
            req.fileValidationError = 'El tipo de archivo no es válido.'
            callback(null, false)
        }
      },
      limits: {
        fileSize: 1024 * 1024 * (Number(process.env.LIMIT_FILE_SIZE_MB) || 10),
      },
    })
  )
  async subirArchivo(
    @Req() req: Request,
    @Body() datos: SubirArchivosDto,
    @UploadedFiles() archivos: Array<Express.Multer.File>,
    @Param() param: { tipo: UploadExtension }
  ) {
    const error: any = (req as any).fileValidationError
    if (error) {
      logger.auditError('storage', 'Subir archivo - Finalizó con un error', {
        error,
      })
      throw new PreconditionFailedException(error)
    }
    if (!archivos || archivos.length === 0) {
      logger.auditError('storage', 'Subir archivo - Ningún archivo adjuntado')
      throw new PreconditionFailedException('Debe cargar al menos un archivo.')
    }
    const { tipo } = param
    const rolAuditoria = this.getRol(req)

    const respuesta = await this.storageServicio.subirArchivos(
      archivos,
      datos,
      rolAuditoria,
      tipo
    )
    logger.auditInfo('storage', 'Subir archivo - Finalizó correctamente')
    return this.success(respuesta)
  }

  @ApiOperation({ summary: 'API para obtener la foto de perfil' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, CasbinGuard)
  @Get('/foto-perfil/:nombre')
  @ApiParam({
    name: 'nombre',
    type: String,
    required: true,
    description: 'Nombre uuid de la foto de perfil',
    example: '7942e250-b341-407d-ba9c-e4b97bf89a31.jpeg',
  })
  @ApiDocSuccess('Obtiene la imagen de foto perfil y devuelve en blob')
  async obtenerFotoPerfil(
    @Param() param: { nombre: string },
    @Req() req: Request,
    @Res() res: Response
  ) {
    this.getUser(req)
    const { nombre } = param
    const rutaArchivo = path.resolve(
      String(STORAGE_NFS_PATH_FOTO_PERFIL),
      nombre
    )
    const existFile = await FileService.existFile(rutaArchivo)
    if (!existFile) {
      throw new PreconditionFailedException('No se encontró la foto de perfil')
    }
    return await this.successFile(res, rutaArchivo)
  }

  @ApiOperation({ summary: 'API para recuperar un archivo por su nombre' })
  @Header('Cross-Origin-Resource-Policy', 'cross-origin')
  @UseGuards(CustomAuthGuard)
  @Get('/archivo/:nombre')
  @ApiParam({
    name: 'nombre',
    type: String,
    required: true,
    description: 'Nombre uuid del archivo',
    example: 'archivo.png',
  })
  @ApiDocSuccess('Obtiene el archivo y devuelve el archivo blob')
  async obtenerArchivo(
    @Param() param: { nombre: string },
    @Res() res: Response
  ) {
    const { nombre } = param
    const rutaStorage = extname(nombre).split('.')

    const rutaBase = path.resolve(
      String(STORAGE_NFS_PATH_TEMPORAL),
      rutaStorage[1]
    )
    const rutaArchivo = path.resolve(rutaBase, nombre)
    return await this.successFile(res, rutaArchivo)
  }

  @ApiOperation({ summary: 'API para recuperar un archivo por su nombre' })
  @ApiBearerAuth()
  @Header('Cross-Origin-Resource-Policy', 'cross-origin')
  @UseGuards(CustomAuthGuard)
  @Get('/image-html/:nombre')
  @ApiParam({
    name: 'nombre',
    type: String,
    required: true,
    description: 'Nombre uuid del archivo',
    example: 'archivo.png',
  })
  @ApiDocSuccess('Obtiene el archivo y devuelve el archivo blob')
  async obtenerImgHTML(
    @Param() param: { nombre: string },
    @Res() res: Response
  ) {
    const { nombre } = param
    const rutaArchivo = path.resolve(
      String(STORAGE_NFS_PATH_IMAGE_HTML),
      nombre
    )
    return await this.successFile(res, rutaArchivo, {
      'Content-Type': 'image/*',
    })
  }

  @ApiOperation({ summary: 'API para recuperar el logo de la entidad' })
  @Get('/archivo/logo/:nombre')
  @ApiParam({
    name: 'nombre',
    type: String,
    required: true,
    description: 'Nombre uuid de la imagen',
    example: '7942e250-b341-407d-ba9c-e4b97bf89a31.jpeg',
  })
  @ApiDocSuccess('Obtiene la imagen del logo y devuelve en blob')
  async obtenerArchivoLogo(
    @Param() param: { nombre: string },
    @Res() res: Response
  ) {
    const { nombre } = param

    const rutaArchivo = path.resolve(
      String(STORAGE_NFS_PATH_LOGO_ENTIDAD),
      nombre
    )
    const existFile = await FileService.existFile(rutaArchivo)
    if (!existFile) {
      throw new PreconditionFailedException(
        'No se encontró el logo de la entidad'
      )
    }
    return await this.successFile(res, rutaArchivo)
  }

  @ApiOperation({ summary: 'API para eliminar un archivo' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, CasbinGuard)
  @Delete('/archivo/:nombre/eliminar')
  @ApiDocSuccess('Elimina el archivo')
  async eliminarArchivo(
    @Req() req: Request,
    @Param() param: { nombre: string }
  ) {
    const nombreArchivo = param.nombre
    const respuesta = await this.storageServicio.eliminarArchivo(nombreArchivo)
    logger.auditInfo('storage', `Archivo eliminado`, {
      usuario: req.user?.id,
      fileName: nombreArchivo,
    })
    return this.success(respuesta)
  }
}
