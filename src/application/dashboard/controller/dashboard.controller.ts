import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common'
import { CasbinGuard } from '../../../core/authorization/guards/casbin.guard'
import { JwtAuthGuard } from '../../../core/authentication/guards/jwt-auth.guard'
import { BaseController } from '../../../common/base'
import { Request } from 'express'
import { DashboardService } from '../service'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { IdRolEnum } from '../../../core/authorization/rol.enum'
import { ParticipanteAuditoria } from '../../../common/dto/abstract-controller.dto'
import { TipoParticipanteDto } from '../../correspondencia/bandeja-documentos/dto'
import { FiltroChartDashboardDto } from '../dto'

@Controller('dashboard')
@UseGuards(JwtAuthGuard, CasbinGuard)
@ApiTags('Dashboard')
export class DashboardController extends BaseController {
  constructor(private dashboardServicio: DashboardService) {
    super()
  }

  @ApiOperation({
    summary: 'API para obtener los datos de cards del dashboard',
  })
  @ApiBearerAuth()
  @Get('/cards')
  async obtenerCardsDashboard(
    @Req() req: Request,
    @Query() datos: TipoParticipanteDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const rolAuditoria = this.getRol(req)

    let participante: ParticipanteAuditoria | undefined = undefined
    if (rolAuditoria !== IdRolEnum.ADMINISTRADOR_ENTIDAD) {
      participante = this.getParticipante(req)
    }

    const respuesta = await this.dashboardServicio.obtenerCardsDashboard(
      datos,
      participante,
      rolAuditoria,
      usuarioAuditoria
    )

    return this.success(respuesta)
  }

  @ApiOperation({ summary: 'API para los datos de charts del dashboard' })
  @ApiBearerAuth()
  @Get('/charts')
  async obtenerChartsDashboard(
    @Req() req: Request,
    @Query() datos: FiltroChartDashboardDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const rolAuditoria = this.getRol(req)

    const respuesta = await this.dashboardServicio.obtenerChartsDashboard(
      datos,
      rolAuditoria,
      usuarioAuditoria
    )

    return this.success(respuesta)
  }
}
