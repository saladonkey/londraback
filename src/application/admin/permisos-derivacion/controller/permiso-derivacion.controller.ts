import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common'
import { JwtAuthGuard } from '../../../../core/authentication/guards/jwt-auth.guard'
import { CasbinGuard } from '../../../../core/authorization/guards/casbin.guard'
import { BaseController } from '../../../../common/base'
import { Request } from 'express'
import { CrearPermisoDerivacionDto } from '../dto'
import { PermisoDerivacionService } from '../service'
import { FiltroListaGruposDerivacionDto, ParamTipoDerivacionDto } from '../dto'
import { FiltrosListarArbolPermisosDerivacionDto } from '../dto/filtro-listar-arbol-permisos-derivacion.dto'
import { PermisosConfiguracionesService } from '../service'
import { Messages } from '../../../../common/constants/response-messages'
import { TipoPermisosDerivacionEnum } from '../constant'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'

@Controller('admin/permisos-derivacion')
@ApiTags('Permisos derivación')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class PermisoDerivacionController extends BaseController {
  constructor(
    private permisosDerivacionServicio: PermisoDerivacionService,
    private permisosConfiguracionesService: PermisosConfiguracionesService
  ) {
    super()
  }

  @ApiOperation({
    summary: 'API para recuperar árbol con permisos de derivación',
  })
  @ApiBearerAuth()
  @Get('/')
  async listarArbolObjetosConPermisosDerivacion(
    @Query()
    filtrosListarArbolPermisosDerivacionDto: FiltrosListarArbolPermisosDerivacionDto
  ) {
    const result =
      await this.permisosDerivacionServicio.listarArbolObjetosConPermisosDerivacion(
        filtrosListarArbolPermisosDerivacionDto
      )
    return this.success(result)
  }

  @ApiOperation({ summary: 'API para iniciar permisos de derivación' })
  @ApiBearerAuth()
  @Get('/iniciar')
  async incializarPermisosDerivacion() {
    const result =
      await this.permisosDerivacionServicio.incializarPermisosDerivacion()
    return this.success(result, Messages.PERMISOS_RESTABLECER)
  }

  @ApiOperation({ summary: 'API para crear permisos de derivación' })
  @ApiBearerAuth()
  @Post('/')
  async crearPermisoDerivacion(
    @Req() req: Request,
    @Body() datos: CrearPermisoDerivacionDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const result = await this.permisosDerivacionServicio.crearPermisoDerivacion(
      datos,
      usuarioAuditoria
    )
    const mensajes = {
      [TipoPermisosDerivacionEnum.UNIDAD]: Messages.PERMISOS_CREATE_U,
      [TipoPermisosDerivacionEnum.CARGO]: Messages.PERMISOS_CREATE_C,
      [TipoPermisosDerivacionEnum.VENTANILLA]: Messages.PERMISOS_CREATE_V,
      [TipoPermisosDerivacionEnum.VENTANILLA_DIGITAL]:
        Messages.PERMISOS_CREATE_D,
      [TipoPermisosDerivacionEnum.GESTOR_CORRESPONDENCIA]:
        Messages.PERMISOS_CREATE_G,

      default: Messages.PERMISOS_CREATE,
    }

    const mensajeReturn = mensajes[datos.origenTipo] || mensajes.default
    return this.successCreate(result, mensajeReturn)
  }

  @ApiOperation({ summary: 'API para listar grupos de derivación' })
  @ApiBearerAuth()
  @Get('/lista-grupos/:tipo')
  async listarGrupos(
    @Query() paginacionQueryDto: FiltroListaGruposDerivacionDto,
    @Param() params: ParamTipoDerivacionDto
  ) {
    const { tipo: tipoDerivacion } = params
    const result = await this.permisosDerivacionServicio.listarGrupos(
      tipoDerivacion,
      paginacionQueryDto
    )
    return this.successListRows(result)
  }

  @ApiOperation({
    summary: 'API para recuperar permisos de derivación de ventanilla digital',
  })
  @ApiBearerAuth()
  @Get('/permisos-ventanilla-digital')
  async obtnerPermisosDerivacionVentanillaDigital() {
    const result =
      await this.permisosConfiguracionesService.opcionesParaVentanillaDigital()
    return this.success(result)
  }
}
