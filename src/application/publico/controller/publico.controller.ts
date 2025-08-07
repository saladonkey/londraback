import { Controller, forwardRef, Get, Inject } from '@nestjs/common'
import { BaseController } from '../../../common/base'
import { EntidadService } from '../../admin/entidades/service'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'

@ApiTags('Público')
@Controller('publico')
export class PublicoController extends BaseController {
  constructor(
    @Inject(forwardRef(() => EntidadService))
    private entidadServicio: EntidadService
  ) {
    super()
  }

  @ApiOperation({
    summary: 'API para recuperar los datos públicos de la entidad',
  })
  @ApiBearerAuth()
  @Get('perfil/entidad')
  async listar() {
    try {
      const datosEntidad = await this.entidadServicio.buscarPerfilEntidad()
      return this.success({ configurada: true, datosEntidad })
    } catch (err) {
      return this.success({ configurada: false })
    }
  }
}
