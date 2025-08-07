import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common'
import { AprobacionDocumentoService } from '../service/aprobacion-documento.service'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { BaseController } from '../../../common/base'
import { JwtAuthGuard } from '../../../core/authentication/guards/jwt-auth.guard'
import { CasbinGuard } from '../../../core/authorization/guards/casbin.guard'
import { OidcAccessToken } from '../../../core/authentication/decorator/oidc-access-token.decorator'
import { Request } from 'express'

@Controller('aprobaciones')
@ApiTags('Aprobación documentos')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class AprobacionDocumentoController extends BaseController {
  constructor(private aprobacionDocumentoService: AprobacionDocumentoService) {
    super()
  }

  @ApiOperation({
    summary: 'Aprobar múltiples documentos',
    description: 'Recurso para solicitar la aprobación de múltiples documentos',
  })
  @ApiBearerAuth()
  @Post('/interno/aprobar-multiple')
  async aprobarMultiplesDocumentos(
    @Req() req: Request,
    @OidcAccessToken() accessToken: string,
    @Body() ids: string[]
  ) {
    const idUsuario = this.getUser(req)
    const respuesta =
      await this.aprobacionDocumentoService.aprobarMultiplesDocumentos(
        ids,
        idUsuario,
        accessToken
      )
    return this.success(respuesta)
  }

  @ApiOperation({
    summary: 'Aprobar múltiples documentos',
    description: 'Recurso para solicitar la aprobación de múltiples documentos',
  })
  @ApiBearerAuth()
  @Post('/interno/aprobar-individual')
  async aprobarDocumentoIndividual(
    @Req() req: Request,
    @OidcAccessToken() accessToken: string,
    @Body()
    body: {
      idDocumento: string
    }
  ) {
    const idUsuario = this.getUser(req)
    const respuesta =
      await this.aprobacionDocumentoService.aprobarMultiplesDocumentos(
        [body.idDocumento],
        idUsuario,
        accessToken,
        false
      )
    return this.success(respuesta)
  }
}
