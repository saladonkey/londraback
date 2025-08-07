import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common'
import { BaseController } from '../../../common/base'
import { JwtAuthGuard } from '../../../core/authentication/guards/jwt-auth.guard'
import { CasbinGuard } from '../../../core/authorization/guards/casbin.guard'
import { DerivacionAutomaticaService } from './derivacion-automatica.service'
import { Request } from 'express'
import { FiltroDestinatarioDto } from '../flujo-aprobacion/dto'

@Controller('componentes/derivacion-automatica')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class DerivacionAutomaticaController extends BaseController {
  constructor(
    private derivacionAutomaticaService: DerivacionAutomaticaService
  ) {
    super()
  }

  @Get('/')
  async listarPermisosDerivacion(
    @Req() req: Request,
    @Query() query: FiltroDestinatarioDto
  ) {
    const participante = this.getParticipante(req)
    const usuarioAuditoria = this.getUser(req)

    const result =
      await this.derivacionAutomaticaService.obtenerListaDestinatarios(
        query,
        usuarioAuditoria,
        participante
      )
    return this.successList(result)
  }
}
