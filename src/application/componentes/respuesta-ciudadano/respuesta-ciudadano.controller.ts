import { Controller, Get, Param, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../../../core/authentication/guards/jwt-auth.guard'
import { CasbinGuard } from '../../../core/authorization/guards/casbin.guard'
import { BaseController } from '../../../common/base'
import { RespuestaCiudadanoService } from './respuesta-ciudadano.service'
import { ParamIdDto } from '../../../common/dto/params-id.dto'
import { ApiParam } from '@nestjs/swagger'

@Controller('componentes/respuesta-ciudadano')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class RespuestaCiudadanoController extends BaseController {
  constructor(private respuestaCiudadanoServicio: RespuestaCiudadanoService) {
    super()
  }

  @Get('/hoja-ruta/:id')
  @ApiParam({ name: 'id', type: String, description: 'Id de la hoja de ruta' })
  async listarCiudadanosRespuesta(@Param() param: ParamIdDto) {
    const { id: idHojaRuta } = param
    const result =
      await this.respuestaCiudadanoServicio.listarCiudadanosRespuesta(
        idHojaRuta
      )
    return this.successList(result)
  }
}
