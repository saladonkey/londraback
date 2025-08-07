import {
  Body,
  Controller,
  Delete,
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
import { DestinatarioService } from '../service'
import { ParamIdDto } from '../../../../common/dto/params-id.dto'
import { FiltrosDestinatarioDto } from '../dto/filtro-destinatario.dto'
import { CrearActualizarDestinatariosDto } from '../dto'
import { ApiParam, ApiTags } from '@nestjs/swagger'
import {
  ApiDocSuccessCreate,
  ApiDocSuccessList,
  ApiDocSuccessUpdate,
} from '../../../../common/decorators'
import {
  CreacionRespuestaDestinatarioDto,
  ListaDestinatariosRespuestaDto,
} from '../dto/respuesta/respuesta-destinatarios.dto'
import { Messages } from '../../../../common/constants/response-messages'
import { CustomThrottlerGuard } from '../../../../core/authentication/guards/throttler-custom.guard'

@Controller('admin/destinatarios')
@UseGuards(JwtAuthGuard, CasbinGuard)
@ApiTags('Destinatarios')
export class DestinatarioController extends BaseController {
  constructor(private destinatarioServicio: DestinatarioService) {
    super()
  }

  @ApiDocSuccessUpdate('Sincronización de los destinatarios creados')
  @Patch('/sincronizar')
  async sincronizarDestinatarios(@Req() req: Request) {
    const usuarioAuditoria = this.getUser(req)

    const result =
      await this.destinatarioServicio.sincronizarDestinatarios(usuarioAuditoria)
    return this.successUpdate(result, Messages.DESTINATARIO_SYNC)
  }

  @ApiDocSuccessList('Lista de destinatarios', ListaDestinatariosRespuestaDto)
  @Get('/')
  async listar(@Query() paginacionQueryDto: FiltrosDestinatarioDto) {
    const result = await this.destinatarioServicio.listar(paginacionQueryDto)
    return this.successListRows(result)
  }

  @Get('/entidades')
  async listarEntidades() {
    const result = await this.destinatarioServicio.listarEntidades()
    return this.success(result)
  }

  @ApiDocSuccessCreate(
    'Creación de un nuevo destinatario',
    CreacionRespuestaDestinatarioDto
  )
  @UseGuards(CustomThrottlerGuard)
  @Post('/')
  async crearDestinatario(
    @Req() req: Request,
    @Body() datos: CrearActualizarDestinatariosDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const result = await this.destinatarioServicio.crearDestinatario(
      datos,
      usuarioAuditoria
    )
    return this.successCreate(result)
  }

  @ApiDocSuccessUpdate('Actualización de los destinatarios creados')
  @ApiParam({
    description: 'id del destinatario',
    required: true,
    example: '1',
    name: 'id',
  })
  @UseGuards(CustomThrottlerGuard)
  @Patch(':id')
  async actualizar(
    @Param() params: ParamIdDto,
    @Req() req: Request,
    @Body() datos: CrearActualizarDestinatariosDto
  ) {
    const { id: idDestinatario } = params
    const usuarioAuditoria = this.getUser(req)
    const result = await this.destinatarioServicio.actualizarDestinatario(
      idDestinatario,
      datos,
      usuarioAuditoria
    )
    return this.successUpdate(result)
  }

  @ApiDocSuccessUpdate('Activación del destinatario creado')
  @ApiParam({
    description: 'id del destinatario',
    required: true,
    example: '1',
    name: 'id',
  })
  @UseGuards(CustomThrottlerGuard)
  @Patch('/:id/activacion')
  async activar(@Req() req: Request, @Param() params: ParamIdDto) {
    const { id: idDestinatario } = params
    const usuarioAuditoria = this.getUser(req)
    const result = await this.destinatarioServicio.activar(
      idDestinatario,
      usuarioAuditoria
    )
    return this.successUpdate(result)
  }

  @ApiDocSuccessUpdate('Inactivación del destinatario creado')
  @ApiParam({
    description: 'id del destinatario',
    required: true,
    example: '1',
    name: 'id',
  })
  @UseGuards(CustomThrottlerGuard)
  @Patch('/:id/inactivacion')
  async inactivar(@Req() req: Request, @Param() params: ParamIdDto) {
    const { id: idDestinatario } = params
    const usuarioAuditoria = this.getUser(req)
    const result = await this.destinatarioServicio.inactivar(
      idDestinatario,
      usuarioAuditoria
    )
    return this.successUpdate(result)
  }

  @UseGuards(CustomThrottlerGuard)
  @Delete(':id')
  async eliminar(@Param() params: ParamIdDto) {
    const { id: idDestinatario } = params

    const result = await this.destinatarioServicio.eliminar(idDestinatario)
    return this.successDelete(result, Messages.DESTINATARIO_DELETE)
  }
}
