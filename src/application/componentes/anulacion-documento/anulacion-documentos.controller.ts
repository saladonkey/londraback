import { Controller, Get, Query, UseGuards } from '@nestjs/common'
import { BaseController } from '../../../common/base'
import { AnulacionDocumentoService } from './anulacion-documento.service'
import { ApiTags } from '@nestjs/swagger'
import { ApiDocSuccessList } from '../../../common/decorators'
import { FiltroListaReferenciasDocumentoDto } from '../referencia/dto'
import { ListaDocumentosAnulacionDto } from './dto'
import { JwtAuthGuard } from '../../../core/authentication/guards/jwt-auth.guard'
import { CasbinGuard } from '../../../core/authorization/guards/casbin.guard'

@Controller('componentes/anulacion-documento')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class AnulacionDocumentosController extends BaseController {
  constructor(private anulacionDocumentoServicio: AnulacionDocumentoService) {
    super()
  }

  @ApiTags('Componentes documentos anulación')
  @ApiDocSuccessList(
    'Lista de referencias de documentos',
    ListaDocumentosAnulacionDto
  )
  @Get('/documentos')
  async listarDocumentos(@Query() filtro: FiltroListaReferenciasDocumentoDto) {
    const resultado =
      await this.anulacionDocumentoServicio.listarDocumentosAnulacion(filtro)
    return this.successListRows(resultado)
  }
}
