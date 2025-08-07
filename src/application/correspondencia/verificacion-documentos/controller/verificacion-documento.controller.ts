import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  PreconditionFailedException,
  Req,
  Res,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common'
import { BaseController } from '../../../../common/base'
import { VerificacionDocumentoService } from '../service/verificacion-documentos.service'
import { ConsultaDocumentoDto } from '../types/consulta-documento.dto'
import { FileInterceptor } from '@nestjs/platform-express'
import path from 'path'
import { STORAGE_NFS_PATH_DOCUMENTOS } from '../../../../common/constants'
import { ConsultaDocumentoQR } from '../types/consulta-documento-qr.dto'
import { MemoryOptions } from '../../../storage/service/multer.config'
import { ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger'
import { RecaptchaGuard } from '../../../../core/authentication/guards/recaptcha.guards'
import { OmitirLogBitacora } from 'src/common/interceptors'
import { Request, Response } from 'express'

@ApiTags('Verificación documentos ')
@Controller('verificacion-documentos')
export class VerificacionDocumentoController extends BaseController {
  constructor(
    private verificacionDocumentoService: VerificacionDocumentoService
  ) {
    super()
  }

  @ApiOperation({ summary: 'API para verificar un documento por código cite' })
  @UseGuards(RecaptchaGuard)
  @Post('/buscar')
  async verificarPorCodigoCITE(@Body() datosConsulta: ConsultaDocumentoDto) {
    const result =
      await this.verificacionDocumentoService.verificarPorCodigoCite(
        datosConsulta
      )
    return this.success(result)
  }

  @ApiOperation({ summary: 'API para verificar un documento por código QR' })
  @UseGuards(RecaptchaGuard)
  @Get(':codigo')
  async verificarQR(@Param() codigo: ConsultaDocumentoQR) {
    const result =
      await this.verificacionDocumentoService.verificarPorQR(codigo)
    return this.successList(result)
  }

  @ApiOperation({ summary: 'API para devolver un documento pdf por el nombre' })
  @Get('pdf/:nombre')
  async obtenerArchivo(@Param() pdf: { nombre: string }, @Res() res: Response) {
    const { nombre } = pdf
    const rutaArchivo = path.resolve(STORAGE_NFS_PATH_DOCUMENTOS, nombre)
    return await this.successFile(res, rutaArchivo)
  }

  @ApiOperation({ summary: 'API para verificar un documento PDF' })
  @OmitirLogBitacora()
  @UseGuards(RecaptchaGuard)
  @Post('/pdf')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('archivo', MemoryOptions))
  async verificarDocumentoPDF(@Req() req: Request) {
    const fileBuffer = req.file?.buffer
    if (!fileBuffer) {
      throw new PreconditionFailedException('Se requiere el buffer del archivo')
    }
    const result =
      await this.verificacionDocumentoService.verificarDocumentoPdf(fileBuffer)
    return this.success(result)
  }
}
