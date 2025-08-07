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
import { BaseController } from '../../../common/base'
import { Messages } from '../../../common/constants/response-messages'
import { ParamIdDto } from '../../../common/dto/params-id.dto'
import { UtilService } from '../../../common/lib/util.service'
import { ApiTags } from '@nestjs/swagger'
import { JwtAuthGuard } from '../../../core/authentication/guards/jwt-auth.guard'
import { CasbinGuard } from '../../../core/authorization/guards/casbin.guard'
import {
  ActualizarConfigPermisoCompartidoDto,
  ActualizarUsuarioCompartidoDto,
  CrearUsuarioCompartidoParaDocumentoDto,
  CrearUsuarioCompartidoParaHojaRutaDto,
  EliminarUsuarioCompartidoDto,
  FiltroBandejaCompartidosConmigoDto,
  FiltrosBuscarUsuariosDto,
} from '../dto'
import { Request } from 'express'
import { CompartirDocumentoService, CompartirHojaRutaService } from '../service'
import { TipoParticipanteDto } from '../../correspondencia/bandeja-documentos/dto'
import { CustomThrottlerGuard } from '../../../core/authentication/guards/throttler-custom.guard'

@ApiTags('Compartir')
@UseGuards(JwtAuthGuard, CasbinGuard)
@Controller('compartir')
export class CompartidosController extends BaseController {
  constructor(
    private compartirDocumentoServicio: CompartirDocumentoService,
    private compartirHojaRutaServicio: CompartirHojaRutaService
  ) {
    super()
  }

  @Get('/buscar-usuarios')
  async buscarUsuarios(@Query() paginacionQueryDto: FiltrosBuscarUsuariosDto) {
    const resultado =
      await this.compartirDocumentoServicio.buscarUsuarios(paginacionQueryDto)
    return this.successListRows(resultado)
  }

  @Get('/documentos')
  async listarDocumentosCompartidosConmigo(
    @Req() req: Request,
    @Query() filtro: FiltroBandejaCompartidosConmigoDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const resultado =
      await this.compartirDocumentoServicio.listarDocumentosCompartidosConmigo(
        filtro,
        usuarioAuditoria
      )
    return this.successListRows(resultado)
  }

  @Get('/documentos/:id/detalle')
  async obtenerDetalleParaCompartirDocumento(
    @Req() req: Request,
    @Param() params: ParamIdDto,
    @Query() query: TipoParticipanteDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const { realizarAccionComo } = query
    const resultado =
      await this.compartirDocumentoServicio.obtenerDetalleParaCompartir(
        params.id,
        this.getParticipante(req),
        realizarAccionComo,
        usuarioAuditoria
      )
    return this.success(resultado)
  }

  @UseGuards(CustomThrottlerGuard)
  @Post('/documentos/:id')
  async crearUsuarioCompartidoParaDocumento(
    @Req() req: Request,
    @Body() datos: CrearUsuarioCompartidoParaDocumentoDto,
    @Param() params: ParamIdDto,
    @Query() query: TipoParticipanteDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const { realizarAccionComo } = query
    const resultado =
      await this.compartirDocumentoServicio.crearUsuarioCompartido(
        params.id,
        datos,
        this.getParticipante(req),
        realizarAccionComo,
        usuarioAuditoria
      )
    const mensaje = Messages.CREAR_USUARIO_COMPARTIDO_SUCCESS
    return this.success(resultado, mensaje)
  }

  @UseGuards(CustomThrottlerGuard)
  @Patch('/documentos/:id')
  async actualizarUsuarioCompartidoParaDocumento(
    @Req() req: Request,
    @Body() datos: ActualizarUsuarioCompartidoDto,
    @Param() params: ParamIdDto,
    @Query() query: TipoParticipanteDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const { realizarAccionComo } = query
    const resultado =
      await this.compartirDocumentoServicio.actualizarUsuarioCompartido(
        params.id,
        datos,
        this.getParticipante(req),
        realizarAccionComo,
        usuarioAuditoria
      )
    const mensaje = UtilService.reemplazarValores(
      Messages.ACTUALIZAR_USUARIO_COMPARTIDO_SUCCESS,
      { nombreUsuario: resultado.nombreUsuario }
    )
    return this.successUpdate(resultado, mensaje)
  }

  @UseGuards(CustomThrottlerGuard)
  @Patch('/documentos/:id/config')
  async actualizarConfigPermisoCompartido(
    @Req() req: Request,
    @Body() datos: ActualizarConfigPermisoCompartidoDto,
    @Param() params: ParamIdDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    await this.compartirDocumentoServicio.actualizarConfigPermisoCompartido(
      params.id,
      datos,
      usuarioAuditoria
    )
    return this.successUpdate(
      null,
      Messages.ACTUALIZAR_PERMISOS_COMPARTIDO_SUCCESS
    )
  }

  @UseGuards(CustomThrottlerGuard)
  @Delete('/documentos/:id')
  async eliminarUsuarioCompartidoPorDocumento(
    @Req() req: Request,
    @Body() datos: EliminarUsuarioCompartidoDto,
    @Param() params: ParamIdDto,
    @Query() query: TipoParticipanteDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const { realizarAccionComo } = query
    await this.compartirDocumentoServicio.eliminarUsuarioCompartido(
      params.id,
      datos,
      this.getParticipante(req),
      realizarAccionComo,
      usuarioAuditoria
    )
    return this.successDelete(null)
  }

  @UseGuards(CustomThrottlerGuard)
  @Delete('/documentos/:id/finalizar')
  async eliminarTodosUsuariosCompartidosPorDocumento(
    @Req() req: Request,
    @Param() params: ParamIdDto,
    @Query() query: TipoParticipanteDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const { realizarAccionComo } = query
    await this.compartirDocumentoServicio.eliminarTodosUsuariosCompartidos(
      params.id,
      this.getParticipante(req),
      realizarAccionComo,
      usuarioAuditoria
    )
    return this.successDelete(
      null,
      Messages.ELIMINAR_TODOS_USUARIOS_COMPARTIDOS_SUCCESS
    )
  }

  @Get('/hojas-ruta')
  async listardoHojasRutaCompartidasConmigo(
    @Req() req: Request,
    @Query() filtro: FiltroBandejaCompartidosConmigoDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const resultado =
      await this.compartirHojaRutaServicio.listardoHojasRutaCompartidasConmigo(
        filtro,
        usuarioAuditoria
      )

    return this.successListRows(resultado)
  }

  @Get('/hojas-ruta/:id/detalle')
  async obtenerDetalleParaCompartirHojaRuta(
    @Req() req: Request,
    @Param() params: ParamIdDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const resultado =
      await this.compartirHojaRutaServicio.obtenerDetalleParaCompartir(
        params.id,
        usuarioAuditoria
      )
    return this.success(resultado)
  }

  @UseGuards(CustomThrottlerGuard)
  @Post('/hojas-ruta/:id')
  async crearUsuarioCompartidoParaHojaRuta(
    @Req() req: Request,
    @Body() datos: CrearUsuarioCompartidoParaHojaRutaDto,
    @Param() params: ParamIdDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const resultado =
      await this.compartirHojaRutaServicio.crearUsuarioCompartido(
        params.id,
        datos,
        usuarioAuditoria
      )
    const mensaje = Messages.CREAR_USUARIO_COMPARTIDO_SUCCESS
    return this.success(resultado, mensaje)
  }

  @UseGuards(CustomThrottlerGuard)
  @Patch('/hojas-ruta/:id')
  async actualizarUsuarioCompartidoParaHojaRuta(
    @Req() req: Request,
    @Body() datos: ActualizarUsuarioCompartidoDto,
    @Param() params: ParamIdDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const resultado =
      await this.compartirHojaRutaServicio.actualizarUsuarioCompartido(
        params.id,
        datos,
        usuarioAuditoria
      )
    const mensaje = UtilService.reemplazarValores(
      Messages.ACTUALIZAR_USUARIO_COMPARTIDO_SUCCESS,
      { nombreUsuario: resultado.nombreUsuario }
    )
    return this.successUpdate(resultado, mensaje)
  }

  @UseGuards(CustomThrottlerGuard)
  @Delete('/hojas-ruta/:id')
  async eliminarUsuarioCompartidoParaHojaRuta(
    @Req() req: Request,
    @Body() datos: EliminarUsuarioCompartidoDto,
    @Param() params: ParamIdDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    await this.compartirHojaRutaServicio.eliminarUsuarioCompartido(
      params.id,
      datos,
      usuarioAuditoria
    )
    return this.successDelete(null)
  }

  @UseGuards(CustomThrottlerGuard)
  @Delete('/hojas-ruta/:id/finalizar')
  async eliminarTodosUsuariosCompartidosParaHojaRuta(
    @Req() req: Request,
    @Param() params: ParamIdDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    await this.compartirHojaRutaServicio.eliminarTodosUsuariosCompartidos(
      params.id,
      usuarioAuditoria
    )
    return this.successDelete(
      null,
      Messages.ELIMINAR_TODOS_USUARIOS_COMPARTIDOS_SUCCESS
    )
  }
}
