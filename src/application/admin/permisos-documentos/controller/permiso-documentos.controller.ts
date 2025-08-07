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
import {
  CrearPermisoDocumentosDto,
  FiltroListaGruposDocumentosDto,
  FiltrosListarArbolPermisosDocumentosDto,
  ParamTipoDocumentosDto,
} from '../dto'
import { PermisoDocumentosService } from '../service'
import { Messages } from '../../../../common/constants/response-messages'
import { TipoOrigenPermisosDocumentosEnum } from '../constant'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'

@Controller('admin/permisos-documentos')
@ApiTags('Permisos documentos')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class PermisoDocumentosController extends BaseController {
  constructor(private permisosDocumentosServicio: PermisoDocumentosService) {
    super()
  }

  @ApiOperation({ summary: 'API para listar árbol de permisos de documento' })
  @ApiBearerAuth()
  @Get('/')
  async listarArbolObjetosConPermisosDocumentos(
    @Query()
    filtrosListarArbolPermisosDocumentosDto: FiltrosListarArbolPermisosDocumentosDto
  ) {
    const result =
      await this.permisosDocumentosServicio.listarArbolObjetosConPermisosDocumentos(
        filtrosListarArbolPermisosDocumentosDto
      )
    return this.success(result)
  }

  @ApiOperation({ summary: 'API para crear permisos a un documento' })
  @ApiBearerAuth()
  @Post('/')
  async crearPermisoDocumentos(
    @Req() req: Request,
    @Body() datos: CrearPermisoDocumentosDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const result = await this.permisosDocumentosServicio.crearPermisoDocumentos(
      datos,
      usuarioAuditoria
    )
    const mensajes = {
      [TipoOrigenPermisosDocumentosEnum.UNIDAD]:
        Messages.PERMISOS_DOCUMEMTOS_CREATE_U,
      [TipoOrigenPermisosDocumentosEnum.USUARIO]:
        Messages.PERMISOS_DOCUMEMTOS_CREATE_F,
      default: Messages.PERMISOS_DOCUMEMTOS_CREATE,
    }

    const mensajeReturn = mensajes[datos.origenTipo] || mensajes.default
    return this.successCreate(result, mensajeReturn)
  }

  @ApiOperation({ summary: 'API para listar grupos de documentos' })
  @ApiBearerAuth()
  @Get('/lista-grupos/:tipo')
  async listarGrupos(
    @Query() paginacionQueryDto: FiltroListaGruposDocumentosDto,
    @Param() params: ParamTipoDocumentosDto
  ) {
    const { tipo: tipoDocumentos } = params
    const result = await this.permisosDocumentosServicio.listarGrupos(
      tipoDocumentos,
      paginacionQueryDto
    )
    return this.successListRows(result)
  }

  @ApiOperation({ summary: 'API para listar árbol de permisos' })
  @ApiBearerAuth()
  @Get('/lista-permisos')
  async listarPermisos(
    @Query()
    filtrosListarArbolPermisosDocumentosDto: FiltrosListarArbolPermisosDocumentosDto
  ) {
    const result =
      await this.permisosDocumentosServicio.listarPermisosPorOrigen(
        filtrosListarArbolPermisosDocumentosDto
      )
    return this.success(result)
  }
}
