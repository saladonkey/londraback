import { Controller, Get, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../../../core/authentication/guards/jwt-auth.guard'
import { CasbinGuard } from '../../../core/authorization/guards/casbin.guard'
import { BaseController } from '../../../common/base'
import { ClasificacionService } from './clasificacion.service'

@Controller('componentes/clasificacion')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class ClasificacionController extends BaseController {
  constructor(private clasificacionServicio: ClasificacionService) {
    super()
  }

  @Get('/opciones')
  async listarOpciones() {
    const result = await this.clasificacionServicio.listarOpciones()
    return this.success(result)
  }
}
