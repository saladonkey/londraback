import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../../../core/authentication/guards/jwt-auth.guard'
import { CasbinGuard } from '../../../core/authorization/guards/casbin.guard'
import { BaseController } from '../../../common/base'
import { FlujoAprobacionService } from './flujo-aprobacion.service'
import { Request } from 'express'
import { FiltroDestinatarioDto } from './dto'

@Controller('componentes/flujo-aprobacion')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class FlujoAprobacionController extends BaseController {
  constructor(private flujoAprobacionServicio: FlujoAprobacionService) {
    super()
  }

  @Get('/destinatarios-de')
  async listarDestinatariosFlujoAprobacionDE(
    @Req() req: Request,
    @Query() query: FiltroDestinatarioDto
  ) {
    const participante = this.getParticipante(req)
    const usuarioAuditoria = this.getUser(req)

    const result =
      await this.flujoAprobacionServicio.obtenerDestinatariosFlujoAprobacionDE(
        participante,
        query,
        usuarioAuditoria
      )
    return this.success(result)
  }

  @Get('/destinatarios')
  async buscarDestinatariosDocumento(
    @Req() req: Request,
    @Query() query: FiltroDestinatarioDto
  ) {
    const participante = this.getParticipante(req)
    const usuarioAuditoria = this.getUser(req)

    const result = await this.flujoAprobacionServicio.obtenerListaDestinatarios(
      query,
      participante,
      usuarioAuditoria
    )
    return this.success(result)
  }
}
