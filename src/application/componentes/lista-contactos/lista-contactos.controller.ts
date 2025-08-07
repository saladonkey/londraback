import { Controller, Get, Query, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../../../core/authentication/guards/jwt-auth.guard'
import { CasbinGuard } from '../../../core/authorization/guards/casbin.guard'
import { BaseController } from '../../../common/base'
import { ListaContactosService } from './lista-contactos.service'
import { FiltrosDestinatarioDto } from '../../admin/destinatarios/dto/filtro-destinatario.dto'

@Controller('componentes/lista-contactos')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class ListaContactosController extends BaseController {
  constructor(private listaContactosServicio: ListaContactosService) {
    super()
  }

  @Get('/')
  async listarContactos(@Query() query: FiltrosDestinatarioDto) {
    const result = await this.listaContactosServicio.listarContactos(query)
    return this.successList(result)
  }
}
