import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  PreconditionFailedException,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common'
import { JwtAuthGuard } from '../../../../core/authentication/guards/jwt-auth.guard'
import { CasbinGuard } from '../../../../core/authorization/guards/casbin.guard'
import { BaseController } from '../../../../common/base'
import {
  ConsultaUsuarioInternoService,
  UsuarioInternoService,
} from '../service'
import { ActualizarUsuarioInternoDto, CrearUsuarioInternoDto } from '../dto'
import { Request } from 'express'
import { VerificarIdentidadUsuarioDto } from '../../../../core/usuario/dto/verificar-usuario-ciudadania.dto'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { FiltrosUsuarioDto } from '../../../../core/usuario/dto/filtros-usuario.dto'
import { ParamIdDto } from '../../../../common/dto/params-id.dto'
import { PaginacionQueryDto } from '../../../../common/dto/paginacion-query.dto'
import {
  CrearUsuarioCargoDto,
  EditarUsuarioCargoDto,
  EliminarUsuarioCargoDto,
  FinalizarUsuarioCargoDto,
} from '../dto/crear-usuario-cargo.dto'
import {
  CrearUsuarioComisionDto,
  EditarUsuarioComisionDto,
  EliminarUsuarioComisionDto,
  FinalizarUsuarioComisionDto,
} from '../dto/crear-usuario-comision.dto'
import {
  CrearUsuarioRolDto,
  EliminarUsuarioRolDto,
} from '../dto/crear-usuario-rol'
import { Messages } from '../../../../common/constants/response-messages'
import { JustificacionModificacionDto } from '../dto/actualizar-usuario-interno.dto'
import { IdRolEnum } from '../../../../core/authorization/rol.enum'
import { RespuestaListarUsuarioVentanillaDto } from '../dto/respuesta-usuarios-internos.dto'
import { EntidadService } from '../../entidades/service'
import { CustomThrottlerGuard } from '../../../../core/authentication/guards/throttler-custom.guard'

@Controller('admin/usuarios-internos')
@ApiTags('Usuarios Internos')
export class UsuarioInternoController extends BaseController {
  constructor(
    private adminUsuariosInternosServicio: UsuarioInternoService,
    private consultaAdminUsuariosInternosServicio: ConsultaUsuarioInternoService,
    private entidadServicio: EntidadService
  ) {
    super()
  }

  @ApiOperation({ summary: 'API para obtener el listado de usuarios internos' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, CasbinGuard)
  @Get('/')
  async listarUsuariosInternos(@Query() paginacionQueryDto: FiltrosUsuarioDto) {
    const result =
      await this.consultaAdminUsuariosInternosServicio.listarUsuariosInternos(
        paginacionQueryDto
      )
    return this.successListRows(result)
  }

  @ApiOperation({
    summary: 'API para obtener el listado de usuarios internos por región',
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, CasbinGuard)
  @Get('/regional')
  async listarUsuariosInternosRegional(
    @Query() paginacionQueryDto: FiltrosUsuarioDto
  ) {
    const result =
      await this.consultaAdminUsuariosInternosServicio.listarUsuariosInternosRegional(
        paginacionQueryDto
      )
    return this.successListRows(result)
  }

  @ApiOperation({ summary: 'API para crear un nuevo usuarios internos' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, CasbinGuard)
  @Post('/')
  async crearUsuarioInterno(
    @Req() req: Request,
    @Body() datos: CrearUsuarioInternoDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const result = await this.adminUsuariosInternosServicio.crearUsuarioInterno(
      datos,
      usuarioAuditoria
    )
    return this.successCreate(result, Messages.SUCCESS_CREATE_USUARIO)
  }

  @ApiOperation({ summary: 'API para activar al rol Ciudadano' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, CasbinGuard)
  @Post('/activar-ciudadano')
  async activarRolCiudadano(@Req() req: Request) {
    const usuarioAuditoria = this.getUser(req)
    const result =
      await this.adminUsuariosInternosServicio.activarRolCiudadano(
        usuarioAuditoria
      )
    return this.successCreate(
      result,
      Messages.CIUDADANO_ROLE_ENABLED_SUCCESSFULLY
    )
  }

  @ApiOperation({ summary: 'API para recuperar un usuarios interno' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, CasbinGuard)
  @Get('usuario/:id')
  async buscarUsuarioInterno(@Param() params: ParamIdDto, @Req() req: Request) {
    const { id: idUsuario } = params
    const usuarioAuditoria = this.getUser(req)
    const rol = this.getRol(req)
    if (
      idUsuario !== usuarioAuditoria &&
      !(rol === IdRolEnum.ADMINISTRADOR_ENTIDAD)
    ) {
      throw new ForbiddenException()
    }
    const result =
      await this.consultaAdminUsuariosInternosServicio.buscarUsuarioInternoPorId(
        idUsuario
      )
    return this.success(result)
  }

  @ApiOperation({
    summary: 'API para actualizar la información de un usuario interno',
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, CasbinGuard)
  @Patch(':id')
  async actualizarUsuarioInterno(
    @Req() req: Request,
    @Param() params: ParamIdDto,
    @Body() datos: ActualizarUsuarioInternoDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const { id: idUsuario } = params
    const result =
      await this.adminUsuariosInternosServicio.actualizarUsuarioInterno(
        idUsuario,
        datos,
        usuarioAuditoria
      )
    return this.successUpdate(result, Messages.SUCCESS_UPDATE_USUARIO)
  }

  @ApiOperation({ summary: 'API para asignar un cargo' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, CasbinGuard, CustomThrottlerGuard)
  @Post('/usuario/:id/usuarioCargo')
  async crearUsuarioCargo(
    @Req() req: Request,
    @Param('id') idUsuario: string,
    @Body() datos: CrearUsuarioCargoDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const result = await this.adminUsuariosInternosServicio.crearUsuarioCargo(
      datos,
      usuarioAuditoria
    )
    return this.successUpdate(result)
  }

  @ApiOperation({ summary: 'API para actualizar un cargo asignado' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, CasbinGuard, CustomThrottlerGuard)
  @Patch('/usuario/:id/usuarioCargo/:idUsuarioCargo')
  async editarUsuarioCargo(
    @Req() req: Request,
    @Body() datos: EditarUsuarioCargoDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const result = await this.adminUsuariosInternosServicio.editarUsuarioCargo(
      datos,
      usuarioAuditoria
    )
    return this.successUpdate(result)
  }

  @ApiOperation({ summary: 'API para eliminar la asignación a un cargo' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, CasbinGuard, CustomThrottlerGuard)
  @Delete('/usuario/:id/usuarioCargo/:idUsuarioCargo')
  async eliminarUsuarioCargo(
    @Req() req: Request,
    @Body() datos: EliminarUsuarioCargoDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const result =
      await this.adminUsuariosInternosServicio.eliminarUsuarioCargo(
        datos,
        usuarioAuditoria
      )
    return this.successUpdate(result)
  }

  @ApiOperation({ summary: 'API para finalizar un cargo' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, CasbinGuard, CustomThrottlerGuard)
  @Patch('/usuario/:id/usuarioCargo/:idUsuarioCargo/finalizar')
  async finalizarUsuarioCargo(
    @Req() req: Request,
    @Body() datos: FinalizarUsuarioCargoDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const result =
      await this.adminUsuariosInternosServicio.finalizarUsuarioCargo(
        datos,
        usuarioAuditoria
      )
    return this.successUpdate(result, Messages.USUARIO_CARGO_DELETE)
  }

  @ApiOperation({ summary: 'API para crear un usuario comisión' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, CasbinGuard, CustomThrottlerGuard)
  @Post('/usuario/:id/usuarioComision')
  async crearUsuarioComision(
    @Req() req: Request,
    @Param('id') idUsuario: string,
    @Body() datos: CrearUsuarioComisionDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const result =
      await this.adminUsuariosInternosServicio.crearUsuarioComision(
        datos,
        usuarioAuditoria
      )
    return this.successUpdate(result)
  }

  @ApiOperation({ summary: 'API para editar un usuario comisión' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, CasbinGuard, CustomThrottlerGuard)
  @Patch('/usuario/:id/usuarioComision/:idUsuarioComision')
  async editarUsuarioComision(
    @Req() req: Request,
    @Param('id') idUsuario: string,
    @Body() datos: EditarUsuarioComisionDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const result =
      await this.adminUsuariosInternosServicio.editarUsuarioComision(
        idUsuario,
        datos,
        usuarioAuditoria
      )
    return this.successUpdate(result)
  }

  @ApiOperation({ summary: 'API para eliminar usuario comisión' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, CasbinGuard, CustomThrottlerGuard)
  @Delete('/usuario/:id/usuarioComision/:idUsuarioComision')
  async eliminarUsuarioComision(
    @Req() req: Request,
    @Body() datos: EliminarUsuarioComisionDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const result =
      await this.adminUsuariosInternosServicio.eliminarUsuarioComision(
        datos,
        usuarioAuditoria
      )
    return this.successDelete(result)
  }

  @ApiOperation({ summary: 'API para finalizar un usuario comisión' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, CasbinGuard, CustomThrottlerGuard)
  @Patch('/usuario/:id/usuarioComision/:idUsuarioComision/finalizar')
  async finalizarUsuarioComision(
    @Req() req: Request,
    @Body() datos: FinalizarUsuarioComisionDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const result =
      await this.adminUsuariosInternosServicio.finalizarUsuarioComision(
        datos,
        usuarioAuditoria
      )
    return this.successUpdate(result, Messages.USUARIO_COMISION_DELETE)
  }

  @ApiOperation({ summary: 'API para asignar un rol' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, CasbinGuard, CustomThrottlerGuard)
  @Post('/usuario/:id/usuarioRol')
  async crearUsuarioRol(
    @Req() req: Request,
    @Body() datos: CrearUsuarioRolDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const result = await this.adminUsuariosInternosServicio.asignarRol(
      datos,
      usuarioAuditoria
    )
    return this.successCreate(result, Messages.ASIGNACION_ROL_SUCCESS)
  }

  @ApiOperation({ summary: 'API para eliminar asignación de un rol' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, CasbinGuard, CustomThrottlerGuard)
  @Delete('/usuario/:id/usuarioRol/:idUsuarioRol')
  async eliminarUsuarioRol(
    @Req() req: Request,
    @Body() datos: EliminarUsuarioRolDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const result =
      await this.adminUsuariosInternosServicio.eliminarAsignacionRol(
        datos,
        usuarioAuditoria
      )
    return this.success(result, Messages.USUARIO_DELETE)
  }

  @ApiOperation({
    summary: 'API para verificar con ciudadanía en la configuración inicial',
  })
  @Post('/verificar')
  async verificarCiudadania(@Body() usuarioDto: VerificarIdentidadUsuarioDto) {
    const entidadConfigurada =
      await this.entidadServicio.buscarEntidadConfigurada()
    if (entidadConfigurada) {
      throw new PreconditionFailedException(Messages.ENTIDAD_ALREADY_EXISTS)
    }
    const result =
      await this.adminUsuariosInternosServicio.verificarIdentidad(usuarioDto)
    return this.success(result)
  }

  @ApiOperation({
    summary: 'API para verificar un usuario interno por ciudadanía',
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, CasbinGuard)
  @Post('/verificar/usuario')
  async verificarCiudadaniaUsuarioInterno(
    @Body() usuarioDto: VerificarIdentidadUsuarioDto
  ) {
    const result =
      await this.adminUsuariosInternosServicio.verificarIdentidad(usuarioDto)
    return this.success(result, Messages.VALID_USER_CIUDADANIA)
  }

  @ApiOperation({ summary: 'API para recuperar los roles' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, CasbinGuard)
  @Get('/roles')
  async listarRolesAsignar() {
    const result =
      await this.consultaAdminUsuariosInternosServicio.listarRolesUsuariosInternos()
    return this.successList(result)
  }

  // activar usuario
  @ApiOperation({ summary: 'API para activar un usuario interno' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, CasbinGuard)
  @Patch('/:id/activacion')
  async activar(
    @Req() req: Request,
    @Param() params: ParamIdDto,
    @Body() datos: JustificacionModificacionDto
  ) {
    const { id: idUsuario } = params
    const usuarioAuditoria = this.getUser(req)
    const result = await this.adminUsuariosInternosServicio.activarUsuario(
      idUsuario,
      datos.justificacion,
      usuarioAuditoria
    )
    return this.successUpdate(result, Messages.USUARIO_ACTIVE)
  }

  // inactivar usuario
  @ApiOperation({ summary: 'API para inactivar un usuario interno' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, CasbinGuard)
  @Patch('/:id/inactivacion')
  @UseGuards(CustomThrottlerGuard)
  async inactivar(
    @Req() req: Request,
    @Param() params: ParamIdDto,
    @Body() datos: JustificacionModificacionDto
  ) {
    const { id: idUsuario } = params
    const usuarioAuditoria = this.getUser(req)
    const result = await this.adminUsuariosInternosServicio.inactivarUsuario(
      idUsuario,
      datos.justificacion,
      usuarioAuditoria
    )
    return this.successUpdate(result, Messages.USUARIO_INACTIVE)
  }

  @ApiOperation({ summary: 'API para dar de baja un usuario interno' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, CasbinGuard)
  @UseGuards(CustomThrottlerGuard)
  @Patch('/:id/baja')
  async darBajaUsuarioInterno(
    @Req() req: Request,
    @Param() params: ParamIdDto,
    @Body() datos: JustificacionModificacionDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const { id: idUsuario } = params
    const result = await this.adminUsuariosInternosServicio.darBajaUsuario(
      idUsuario,
      datos.justificacion,
      usuarioAuditoria
    )
    return this.successUpdate(result, Messages.USUARIO_BAJA)
  }

  @ApiOperation({
    summary:
      'API para listar los históricos de los cargos de un usuario interno',
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, CasbinGuard)
  @Get('/usuario/:id/historico-cargos')
  async listarhistoricoCargos(
    @Param() params: ParamIdDto,
    @Query() paginacionQueryDto: PaginacionQueryDto
  ) {
    const { id: idUsuario } = params
    const result =
      await this.consultaAdminUsuariosInternosServicio.listarHistoricoCargosUsuarioInterno(
        idUsuario,
        paginacionQueryDto
      )
    return this.successListRows(result)
  }

  @ApiOperation({
    summary:
      'API para recuperar el histórico de comisión de los usuarios internos',
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, CasbinGuard)
  @Get('/usuario/:id/historico-comision')
  async listarHistoricoComisionUsuarioInterno(
    @Param() params: ParamIdDto,
    @Query() paginacionQueryDto: PaginacionQueryDto
  ) {
    const { id: idUsuario } = params
    const result =
      await this.consultaAdminUsuariosInternosServicio.listarHistoricoComisionUsuarioInterno(
        idUsuario,
        paginacionQueryDto
      )
    return this.successListRows(result)
  }

  @ApiOperation({ summary: 'API para recuperar un usuarios ventanilla' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, CasbinGuard)
  @Get('/usuarios-ventanilla/:id')
  async listarUsuariosVentanilla(
    @Param() params: ParamIdDto,
    @Query() paginacionQueryDto: RespuestaListarUsuarioVentanillaDto
  ) {
    const { id: idVentanilla } = params
    const result =
      await this.adminUsuariosInternosServicio.buscarUsuarioVentanilla(
        idVentanilla,
        paginacionQueryDto
      )
    return result
  }
}
