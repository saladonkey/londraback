import { Controller, Get, Query, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../../../core/authentication/guards/jwt-auth.guard'
import { CasbinGuard } from '../../../core/authorization/guards/casbin.guard'
import { BaseController } from '../../../common/base'
import { ReferenciaExternaService } from './referencia-externa.service'
import {
  FiltroListaReferenciasDocumentoExternoDto,
  ListaReferenciasDocumentoExternoDto,
} from './dto'
import { ApiTags } from '@nestjs/swagger'
import { ApiDocSuccessList } from '../../../common/decorators'

@Controller('componentes/referencia-externa')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class ReferenciaExternaController extends BaseController {
  constructor(private referenciaExternaServicio: ReferenciaExternaService) {
    super()
  }

  @ApiTags('Referencias Documentos Externos')
  @ApiDocSuccessList(
    'Lista de referencias de documentos externos',
    ListaReferenciasDocumentoExternoDto
  )
  @Get('/documentos')
  async buscarReferencias(
    @Query() filtro: FiltroListaReferenciasDocumentoExternoDto
  ) {
    const resultado =
      await this.referenciaExternaServicio.listarDocumentos(filtro)
    return this.successListRows(resultado)
  }
}
