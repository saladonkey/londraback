import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common'
import { ConsultaParametroValidacionService } from '../service/consulta'
import { JwtAuthGuard } from '../../../core/authentication/guards/jwt-auth.guard'
import { CasbinGuard } from '../../../core/authorization/guards/casbin.guard'
import { BaseController } from '../../../common/base'
import { PaginacionQueryDto } from '../../../common/dto/paginacion-query.dto'
import { Request } from 'express'
import { ParamIdDto } from '../../../common/dto/params-id.dto'
import { ActualizarParametroValidacionDto } from '../dto'
import { ParametroValidacionService } from '../service'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'

@Controller('parametricas/parametros-validacion')
@ApiTags('Parámetros de validación')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class ParametroValidacionController extends BaseController {
  constructor(
    private parametroValidacionServicio: ParametroValidacionService,
    private consultaParametroValidacionServicio: ConsultaParametroValidacionService
  ) {
    super()
  }
  @ApiOperation({ summary: 'API para recuperar parámetros de validación' })
  @ApiBearerAuth()
  @Get()
  async listar(@Query() paginacionQueryDto: PaginacionQueryDto) {
    const result =
      await this.consultaParametroValidacionServicio.listar(paginacionQueryDto)
    return this.successListRows(result)
  }

  @ApiOperation({ summary: 'API para actualizar un parámetro de validación' })
  @ApiBearerAuth()
  @Patch(':id')
  async actualizar(
    @Param() params: ParamIdDto,
    @Req() req: Request,
    @Body() parametroDto: ActualizarParametroValidacionDto
  ) {
    const { id: idParametro } = params
    const usuarioAuditoria = this.getUser(req)
    const result = await this.parametroValidacionServicio.actualizarParametro(
      idParametro,
      parametroDto,
      usuarioAuditoria
    )
    return this.successUpdate(result)
  }
}
