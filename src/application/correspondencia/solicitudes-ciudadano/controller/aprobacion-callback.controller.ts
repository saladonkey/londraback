import { Body, Controller, Post, SetMetadata, UseGuards } from '@nestjs/common'
import { ApiOperation, ApiTags } from '@nestjs/swagger'
import { BaseController } from '../../../../common/base'
import { AprobacionCallbackService } from '../service/aprobacion-callback.service'
import { NotificacionMultipleDto } from '../dto/aprobacion-callback.dto'
import {
  SistemasExternosEnum,
  USUARIO_SISTEMA,
} from '../../../../common/constants'
import { JwtServicioExternoAuthGuard } from '../../../../core/authentication/guards/jwt-servicio-externo-auth.guard'

@SetMetadata('scope', SistemasExternosEnum.APROBACIONES)
@Controller('aprobaciones')
@UseGuards(JwtServicioExternoAuthGuard)
@ApiTags('Aprobaciones')
export class AprobacionCallbackController extends BaseController {
  constructor(private aprobacionCallbackService: AprobacionCallbackService) {
    super()
  }

  @ApiOperation({
    summary: 'Confirmación de Aprobación de documentos',
    description: 'Recurso que es consumido por Aprobaciones CD',
  })
  @Post('callback')
  async callbackConfirmarAprobacionDocumentoCiudadania(
    @Body() body: NotificacionMultipleDto
  ) {
    this.logger.audit('aprob_cd', `APROBACIONES -> LONDRA - POST /callback`, {
      requestBody: body,
    })
    const result =
      await this.aprobacionCallbackService.procesarAprobacionMultiple(
        body,
        USUARIO_SISTEMA
      )
    const successResult = this.success(result)
    this.logger.audit('aprob_cd', 'response: 201 Created', {
      responseBody: successResult,
    })
    return successResult
  }
}
