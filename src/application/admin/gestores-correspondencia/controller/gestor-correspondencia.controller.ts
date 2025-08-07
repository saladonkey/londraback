import { Controller, Param, Patch, Req, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../../../../core/authentication/guards/jwt-auth.guard'
import { CasbinGuard } from '../../../../core/authorization/guards/casbin.guard'
import { BaseController } from '../../../../common/base'
import { GestorCorrespondenciaService } from '../service'
import { ParamIdDto } from '../../../../common/dto/params-id.dto'
import { Request } from 'express'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'

@Controller('admin/gestor-correspondencia')
@ApiTags('Gestor correspondencia')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class GestorCorrespondenciaController extends BaseController {
  constructor(
    private gestorCorrespondenciaServicio: GestorCorrespondenciaService
  ) {
    super()
  }

  @ApiOperation({ summary: 'API para activar un gestor de correspondencia' })
  @ApiBearerAuth()
  @Patch('/:id/activacion')
  async activar(@Req() req: Request, @Param() params: ParamIdDto) {
    const { id: idGestor } = params
    const usuarioAuditoria = this.getUser(req)
    const result = await this.gestorCorrespondenciaServicio.activar(
      idGestor,
      usuarioAuditoria
    )
    return this.successUpdate(result)
  }

  @ApiOperation({ summary: 'API para inactivar un gestor de correspondencia' })
  @ApiBearerAuth()
  @Patch('/:id/inactivacion')
  async inactivar(@Req() req: Request, @Param() params: ParamIdDto) {
    const { id: idGestor } = params
    const usuarioAuditoria = this.getUser(req)
    const result = await this.gestorCorrespondenciaServicio.inactivar(
      idGestor,
      usuarioAuditoria
    )
    return this.successUpdate(result)
  }
}
