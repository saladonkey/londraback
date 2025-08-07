import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common'
import { JwtAuthGuard } from '../../../../core/authentication/guards/jwt-auth.guard'
import { CasbinGuard } from '../../../../core/authorization/guards/casbin.guard'
import { BaseController } from '../../../../common/base'
import { Request } from 'express'
import { CrearVentanillaDto } from '../dto'
import { VentanillaService } from '../service'
import { ActualizarVentanillaDto } from '../dto/actualizar-ventanilla-dto'
import { ParamIdDto } from '../../../../common/dto/params-id.dto'
import { FiltrosVentanillaDto } from '../dto/filtro-ventanilla.dto'
import { Messages } from '../../../../common/constants/response-messages'
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger'
import {
  ApiDocSuccess,
  ApiDocSuccessList,
  ApiDocSuccessUpdate,
} from '../../../../common/decorators/apidoc.decorator'
import {
  CrearVentanillaRespuestaDto,
  ListaVentanillasRespuestaDto,
} from '../dto/respuesta/respuesta-ventanillas.dto'
import { CustomThrottlerGuard } from '../../../../core/authentication/guards/throttler-custom.guard'

@Controller('admin/ventanillas')
@UseGuards(JwtAuthGuard, CasbinGuard)
@ApiTags('Ventanillas')
export class VentanillaController extends BaseController {
  constructor(private ventanillaServicio: VentanillaService) {
    super()
  }

  @ApiOperation({ summary: 'API para recuperar la lista de ventanillas' })
  @ApiBearerAuth()
  @ApiDocSuccessList(
    'Devuelve la lista de ventanillas',
    ListaVentanillasRespuestaDto
  )
  @Get()
  async listar(@Query() paginacionQueryDto: FiltrosVentanillaDto) {
    const result = await this.ventanillaServicio.listar(paginacionQueryDto)
    return this.successListRows(result)
  }

  @ApiOperation({ summary: 'API para crear una nueva ventanilla' })
  @ApiBearerAuth()
  @ApiDocSuccess(
    'Creación de una nueva ventanilla',
    CrearVentanillaRespuestaDto
  )
  @Post('/')
  async crearVentanilla(
    @Req() req: Request,
    @Body() datos: CrearVentanillaDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const result = await this.ventanillaServicio.crearVentanilla(
      datos,
      usuarioAuditoria
    )
    return {
      message: 'Ventanilla registrada exitosamente',
      result,
    }
  }

  @ApiOperation({ summary: 'API para actualizar una ventanilla' })
  @ApiBearerAuth()
  @ApiDocSuccessUpdate('Actualización de las ventanillas creadas')
  @ApiParam({
    description: 'id de la ventanilla',
    required: true,
    example: '1',
    name: 'id',
  })
  @Patch(':id')
  async actualizar(
    @Param() params: ParamIdDto,
    @Req() req: Request,
    @Body() datos: ActualizarVentanillaDto
  ) {
    const { id: idVentanilla } = params
    const usuarioAuditoria = this.getUser(req)
    const result = await this.ventanillaServicio.actualizarVentanilla(
      idVentanilla,
      datos,
      usuarioAuditoria
    )
    return this.successUpdate(result, Messages.VENTANILLA_UPDATE)
  }

  @ApiOperation({ summary: 'API para activar una ventanilla' })
  @ApiBearerAuth()
  @ApiDocSuccessUpdate('Activación de la ventanilla publicada')
  @ApiParam({
    description: 'id de la ventanilla',
    required: true,
    example: '1',
    name: 'id',
  })
  @Patch('/:id/activacion')
  async activar(@Req() req: Request, @Param() params: ParamIdDto) {
    const { id: idVentanilla } = params
    const usuarioAuditoria = this.getUser(req)
    const result = await this.ventanillaServicio.activar(
      idVentanilla,
      usuarioAuditoria
    )
    return this.successUpdate(result, Messages.VENTANILLA_ACTIVE)
  }

  @ApiOperation({ summary: 'API para inactivar una ventanilla' })
  @ApiBearerAuth()
  @ApiDocSuccessUpdate('Inactivación de la ventanilla publicada')
  @ApiParam({
    description: 'id de la ventanilla',
    required: true,
    example: '1',
    name: 'id',
  })
  @UseGuards(CustomThrottlerGuard)
  @Patch('/:id/inactivacion')
  async inactivar(@Req() req: Request, @Param() params: ParamIdDto) {
    const { id: idVentanilla } = params
    const usuarioAuditoria = this.getUser(req)
    const result = await this.ventanillaServicio.inactivar(
      idVentanilla,
      usuarioAuditoria
    )
    return this.successUpdate(result, Messages.VENTANILLA_INACTIVE)
  }
}
