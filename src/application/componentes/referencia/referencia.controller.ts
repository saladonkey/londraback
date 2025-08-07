import { Controller, Get, Query, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../../../core/authentication/guards/jwt-auth.guard'
import { CasbinGuard } from '../../../core/authorization/guards/casbin.guard'
import { BaseController } from '../../../common/base'
import { ReferenciaService } from './referencia.service'
import {
  FiltroListaReferenciasDocumentoDto,
  ListaReferenciasDocumentoDto,
} from './dto'
import { ApiTags } from '@nestjs/swagger'
import { ApiDocSuccessList } from '../../../common/decorators'

@Controller('componentes/referencia')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class ReferenciaController extends BaseController {
  constructor(private referenciaServicio: ReferenciaService) {
    super()
  }

  @ApiTags('Referencias Documentos')
  @ApiDocSuccessList(
    'Lista de referencias de documentos',
    ListaReferenciasDocumentoDto
  )
  @Get('/documentos')
  async buscarReferencias(@Query() filtro: FiltroListaReferenciasDocumentoDto) {
    const resultado = await this.referenciaServicio.listarDocumentos(filtro)
    return this.successListRows(resultado)
  }
}
