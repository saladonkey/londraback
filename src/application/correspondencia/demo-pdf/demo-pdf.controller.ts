import { Body, Controller, Post, Req, Res, UseGuards } from '@nestjs/common'
import { BaseController } from '../../../common/base'
import { ApiTags } from '@nestjs/swagger'
import { CrearPDFDemo } from './dto'
import { DemoPDFService } from './demo.pdf.service'
import { Response, Request } from 'express'
import { FileService } from '../../../common/lib/file.service'
import { CasbinGuard } from '../../../core/authorization/guards/casbin.guard'
import { JwtAuthGuard } from '../../../core/authentication/guards/jwt-auth.guard'

@Controller('demo')
@ApiTags('Demo')
export class DemoPDFController extends BaseController {
  constructor(private DemoPDFServicio: DemoPDFService) {
    super()
  }

  @Post('/generar-pdf')
  @UseGuards(JwtAuthGuard, CasbinGuard)
  async generarPDFEndpoint(
    @Req() req: Request,
    @Res() res: Response,
    @Body() body: CrearPDFDemo
  ) {
    try {
      const usuarioAuditoria = this.getUser(req)
      const nameFile = await this.DemoPDFServicio.generarPDF(
        body,
        usuarioAuditoria
      )
      res.setHeader('Content-Type', 'application/pdf')
      res.setHeader('Content-Disposition', 'attachment; filename=demo.pdf')
      res.sendFile(nameFile)

      // eliminamos el archivo temporal
      await FileService.removeFile(nameFile)
    } catch (error) {
      this.logger.error('Error al generar PDF:', error)
      res.status(500).send('Error al generar el PDF')
    }
  }
}
