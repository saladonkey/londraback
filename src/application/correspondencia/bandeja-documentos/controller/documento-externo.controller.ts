import { Controller, Get, Param, Query, Req, UseGuards } from '@nestjs/common'
import { BaseController } from '../../../../common/base'
import { JwtAuthGuard } from '../../../../core/authentication/guards/jwt-auth.guard'
import { CasbinGuard } from '../../../../core/authorization/guards/casbin.guard'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { ApiDocSuccess } from '../../../../common/decorators/apidoc.decorator'
import { Request } from 'express'
import { FiltroObtenerDocumentoExternoDto } from '../dto'
import { DocumentoExternoService } from '../service/documento-externo.service'

@Controller('documentos-externos')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class DocumentoExternoController extends BaseController {
  constructor(private documentoExternoServicio: DocumentoExternoService) {
    super()
  }

  @ApiOperation({
    summary: 'API obtener los valores del documento externo',
  })
  @ApiBearerAuth()
  @ApiTags('Bandeja de documentos')
  @ApiDocSuccess('Obtiene los valores del documento externo')
  @Get('/documento/:id')
  async obtenerInfoDocumentoExterno(
    @Req() req: Request,
    @Param('id') idDocumento: string, // 'plantillas-4', 'plantillas-5'
    @Query() filtros: FiltroObtenerDocumentoExternoDto
  ) {
    const ciAuditoria = this.getCiAuditoria(req)
    const resultado =
      await this.documentoExternoServicio.obtenerInfoDocumentoExterno(
        idDocumento,
        filtros.citeExterno,
        ciAuditoria
      )
    return this.success(resultado)
  }

  @ApiOperation({
    summary: 'API obtener los valores del documento adjunto',
  })
  @ApiBearerAuth()
  @ApiTags('Bandeja de documentos')
  @ApiDocSuccess('Obtiene los valores del documento adjunto')
  @Get('/adjunto/:id')
  async obtenerInfoAdjuntoExterno(
    @Req() req: Request,
    @Param('id') idAdjunto: string // UUID
  ) {
    const ciAuditoria = this.getCiAuditoria(req)
    const resultado =
      await this.documentoExternoServicio.obtenerInfoAdjuntoExterno(
        idAdjunto,
        ciAuditoria
      )
    return this.success(resultado)
  }
}
