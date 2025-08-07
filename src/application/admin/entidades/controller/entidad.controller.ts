import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common'
import { BaseController } from '../../../../common/base'
import { EntidadService } from '../service'
import { USUARIO_SISTEMA } from '../../../../common/constants'
import {
  ActualizarLogoEntidadDto,
  ConfiguracionInicialDto,
  EditarEntidadDto,
} from '../dto/configuracion-inicial.dto'
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger'
import { Request } from 'express'
import { CasbinGuard } from '../../../../core/authorization/guards/casbin.guard'
import { JwtAuthGuard } from '../../../../core/authentication/guards/jwt-auth.guard'
import {
  ApiDocSuccessList,
  ApiDocSuccessUpdate,
} from '../../../../common/decorators'
import { MostrarEntidadRespuestaDto } from '../dto/respuesta/respuesta-entidad.dto'
import { Messages } from '../../../../common/constants/response-messages'
import { EntidadContactosDto } from '../dto/editar-entidad-contactos.dto'
import { CustomThrottlerGuard } from '../../../../core/authentication/guards/throttler-custom.guard'

@Controller('admin/configuracion-inicial')
export class EntidadController extends BaseController {
  constructor(private entidadServicio: EntidadService) {
    super()
  }

  // rutas publicas
  @ApiOperation({
    summary: 'API para crear una la configuración inicial de una entidad',
  })
  @ApiTags('Configuración Inicial')
  @Post('/')
  async crearEntidadConfig(@Body() datos: ConfiguracionInicialDto) {
    const { correoElectronico } = datos.administrador
    const isValid =
      correoElectronico.length >= 3 && correoElectronico.length <= 100
    if (isValid) {
      const usuarioAuditoria = USUARIO_SISTEMA
      const result = await this.entidadServicio.crearEntidadConfig(
        datos,
        usuarioAuditoria
      )
      return this.successCreate(result)
    }
    throw new BadRequestException('Existen errores de validación')
  }

  @ApiOperation({ summary: 'API para verificar si la entidad fue configurada' })
  @ApiTags('Configuración Inicial')
  @Get('verificar/entidad')
  async buscarEntidadConfigurada() {
    const result = await this.entidadServicio.buscarEntidadConfigurada()
    return this.success({ configurada: !!result })
  }

  @ApiOperation({ summary: 'API para recuperar entidades públicas' })
  @ApiTags('Configuración Inicial')
  @ApiDocSuccessList('Entidad Registrada', MostrarEntidadRespuestaDto)
  @Get('/entidades-publicas')
  async buscarEntidades() {
    const result = await this.entidadServicio.entidadesGobBo()
    return this.success(result)
  }

  // rutas protegidas mediante guards

  @ApiOperation({ summary: 'API para recuperar el perfil de la entidad' })
  @ApiTags('Entidad')
  @ApiBearerAuth()
  @Get('/perfil/entidad')
  @UseGuards(JwtAuthGuard, CasbinGuard)
  async buscarPerfilEntidad() {
    const result = await this.entidadServicio.buscarPerfilEntidad()
    return this.success(result)
  }

  @ApiOperation({ summary: 'API para editar datos de contactos de la entidad' })
  @ApiTags('Entidad')
  @ApiBearerAuth()
  @Patch('/entidad/contactos')
  @UseGuards(JwtAuthGuard, CasbinGuard, CustomThrottlerGuard)
  async editarPerfilEntidad(
    @Req() req: Request,
    @Body() datos: EntidadContactosDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const result = await this.entidadServicio.editarEntidadContactos(
      datos,
      usuarioAuditoria
    )
    return this.success(result, Messages.SUCCESS_UPDATE_ENTIDAD)
  }

  @ApiOperation({ summary: 'API para actualizar la entidad creada' })
  @ApiTags('Entidad')
  @ApiBearerAuth()
  @ApiDocSuccessUpdate('Actualización de la entidad creada')
  @ApiParam({
    description: 'id de la Entidad',
    required: true,
    example: '1',
    name: 'id',
  })
  @UseGuards(JwtAuthGuard, CasbinGuard, CustomThrottlerGuard)
  @Patch('/entidad')
  async actualizarEntidadConfig(
    @Req() req: Request,
    @Body() datos: EditarEntidadDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const result = await this.entidadServicio.actualizarEntidadConfig(
      datos,
      usuarioAuditoria
    )
    return this.successUpdate(result, Messages.SUCCESS_UPDATE_ENTIDAD)
  }

  @ApiOperation({ summary: 'API para actualizar el logo de la entidad' })
  @ApiTags('Entidad')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, CasbinGuard, CustomThrottlerGuard)
  @Patch('/update/logo')
  async actualizarLogoEntidad(
    @Body() data: ActualizarLogoEntidadDto,
    @Req() req: Request
  ) {
    const usuarioAuditoria = this.getUser(req)
    const result = await this.entidadServicio.actualizarLogoEntidad(
      data,
      usuarioAuditoria
    )
    return this.success(result, Messages.ENTIDAD_UPDATE_LOGO)
  }
}
