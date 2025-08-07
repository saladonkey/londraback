import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common'
import { BaseController } from '../../../../common/base'
import { JwtAuthGuard } from '../../../../core/authentication/guards/jwt-auth.guard'
import { SolicitudService } from '../service'
import { Request } from 'express'
import { HojaRutaService } from '../../hojas-ruta/service'
import {
  DesarchivarHojaRutaDto,
  FiltroHojasRutaDto,
  ReabrirHojaRutaDto,
} from '../../hojas-ruta/dto'
import {
  ActualizarSolicitudDto,
  CerrarSolicitudDto,
  CrearSolicitudDto,
} from '../dto'
import { CasbinGuard } from '../../../../core/authorization/guards/casbin.guard'
import { DerivarHojaRutaDto } from '../dto'
import { ParamIdDto } from '../../../../common/dto/params-id.dto'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { ApiDocSuccess } from '../../../../common/decorators/apidoc.decorator'
import { Messages } from '../../../../common/constants/response-messages'
import { ParamBandeja } from '../../../../common/constants/parametro.enum'
import { DatosArchivarHojaRutaDto } from '../../bandeja-hojas-ruta/dto'
import { CustomThrottlerGuard } from '../../../../core/authentication/guards/throttler-custom.guard'

@Controller('solicitudes')
@ApiTags('Solicitudes')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class SolicitudController extends BaseController {
  constructor(
    private solicitudServicio: SolicitudService,
    private hojaRutaServicio: HojaRutaService
  ) {
    super()
  }

  @ApiOperation({ summary: 'API para listar hojas de ruta pendientes' })
  @ApiBearerAuth()
  @Get('/')
  async listarBandejaSolicitudes(
    @Req() req: Request,
    @Query() filtro: FiltroHojasRutaDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const resultado = await this.solicitudServicio.listarHojasRutaPendientes(
      filtro,
      participante,
      usuarioAuditoria
    )
    return this.successListRows(resultado)
  }

  @ApiOperation({ summary: 'API para listar hojas de ruta atendidas' })
  @ApiBearerAuth()
  @Get('/atendidas')
  async listarBandejaSolicitudesAtendidas(
    @Req() req: Request,
    @Query() filtro: FiltroHojasRutaDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const resultado = await this.hojaRutaServicio.listarHojasRutaAtendidas(
      undefined,
      filtro,
      participante,
      usuarioAuditoria
    )
    return this.successListRows(resultado)
  }

  @ApiOperation({ summary: 'API para obtener la plantilla físico' })
  @ApiBearerAuth()
  @Get('/obtener-plantilla-fisico')
  async obtenerPlantillaFisico() {
    const resultado = await this.solicitudServicio.obtenerPlantillaFisico()
    return this.success(resultado)
  }

  @ApiOperation({
    summary:
      'API para obtener el detalle de una hoja de ruta de ventanilla física',
  })
  @ApiBearerAuth()
  @Get('/:id')
  async obtenerDetalle(@Req() req: Request, @Param() param: ParamIdDto) {
    const { id: idHojaRuta } = param

    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const resultado = await this.solicitudServicio.obtenerDetalleFormSolicitud(
      idHojaRuta,
      participante,
      usuarioAuditoria
    )
    return this.success(resultado)
  }

  @ApiOperation({ summary: 'API para crear una solicitud' })
  @ApiBearerAuth()
  @Post('/')
  async crearSolicitud(@Req() req: Request, @Body() datos: CrearSolicitudDto) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const rolAuditoria = this.getRol(req)

    const resultado = await this.solicitudServicio.crearSolicitud(
      datos,
      participante,
      true,
      usuarioAuditoria,
      rolAuditoria
    )
    return this.successCreate(resultado)
  }

  @ApiOperation({ summary: 'API para crear solicitud y generar cite' })
  @ApiBearerAuth()
  @UseGuards(CustomThrottlerGuard)
  @Post('/con-cite')
  async crearSolicitudYGenerarCITE(
    @Req() req: Request,
    @Body() datos: CrearSolicitudDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const rolAuditoria = this.getRol(req)
    const resultado = await this.solicitudServicio.crearSolicitudYGenerarCITE(
      datos,
      participante,
      usuarioAuditoria,
      rolAuditoria
    )
    return this.successCreate(resultado)
  }

  @ApiOperation({ summary: 'API para modificar una solicitud' })
  @ApiBearerAuth()
  @Put('/:id_hoja_ruta')
  async modificarSolicitud(
    @Req() req: Request,
    @Param('id_hoja_ruta') idHojaRuta: string,
    @Body() datos: ActualizarSolicitudDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const rolAuditoria = this.getRol(req)

    const resultado = await this.solicitudServicio.modificarSolicitud(
      idHojaRuta,
      datos,
      participante,
      usuarioAuditoria,
      rolAuditoria
    )
    return this.successUpdate(resultado)
  }

  @ApiOperation({ summary: 'API para eliminar una solicitud' })
  @ApiBearerAuth()
  @Delete('/:id_hoja_ruta')
  async eliminarSolicitud(
    @Req() req: Request,
    @Param('id_hoja_ruta') idHojaRuta: string
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const resultado = await this.solicitudServicio.eliminarSolicitud(
      idHojaRuta,
      participante,
      usuarioAuditoria
    )
    return this.successDelete(resultado)
  }

  @ApiOperation({ summary: 'API para derivar solicitud' })
  @ApiBearerAuth()
  @Post('/:id_hoja_ruta/derivar')
  async derivarSolicitud(
    @Req() req: Request,
    @Param('id_hoja_ruta') idHojaRuta: string,
    @Body() datos: DerivarHojaRutaDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const rolAuditoria = this.getRol(req)
    const resultado = await this.solicitudServicio.derivarSolicitud(
      idHojaRuta,
      datos,
      participante,
      usuarioAuditoria,
      rolAuditoria
    )
    return this.success(resultado)
  }

  @ApiOperation({ summary: 'API para cerrar una hoja de ruta' })
  @ApiBearerAuth()
  @ApiDocSuccess('Cerrar solicitud', CerrarSolicitudDto)
  @Post('/:id_hoja_ruta/cerrar')
  async cerrarHojaRuta(
    @Req() req: Request,
    @Body() datos: CerrarSolicitudDto,
    @Param('id_hoja_ruta') idHojaRuta: string
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const rolAuditoria = this.getRol(req)

    const resultado = await this.solicitudServicio.cerrarSolicitud(
      datos,
      idHojaRuta,
      participante,
      usuarioAuditoria,
      rolAuditoria
    )

    return this.success(resultado, Messages.SOLICITUD_CERRADA_SUCCESS)
  }

  @ApiOperation({ summary: 'API para verificar el cierre de una solicitud' })
  @ApiBearerAuth()
  @Get('/:id_hoja_ruta/verificar-cierre')
  async verificarCierreSolicitud(
    @Req() req: Request,
    @Param('id_hoja_ruta') idHojaRuta: string
  ) {
    const resultado =
      await this.solicitudServicio.verificarCierreSolicitud(idHojaRuta)

    return this.success(resultado)
  }

  @ApiOperation({ summary: 'API para obtener el historial de una solicitud' })
  @ApiBearerAuth()
  @Post('archivar')
  async archivarSolicitud(
    @Req() req: Request,
    @Body() datos: DatosArchivarHojaRutaDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const rolAuditoria = this.getRol(req)

    const resultado = await this.solicitudServicio.moverDeBandejaSolicitud(
      datos,
      ParamBandeja.HOJAS_RUTA_ARCHIVADAS,
      participante,
      rolAuditoria,
      usuarioAuditoria
    )
    return this.success(resultado)
  }

  @ApiOperation({ summary: 'API para obtener el historial de una solicitud' })
  @ApiBearerAuth()
  @Post('/desarchivar')
  async desarchivarSolicitud(
    @Req() req: Request,
    @Body() datos: DesarchivarHojaRutaDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const rolAuditoria = this.getRol(req)

    const resultado = await this.solicitudServicio.moverDeBandejaSolicitud(
      datos,
      ParamBandeja.HOJAS_RUTA_ATENDIDAS,
      participante,
      rolAuditoria,
      usuarioAuditoria
    )
    return this.success(resultado)
  }

  @ApiOperation({ summary: 'API para reabrir una hoja de ruta' })
  @ApiBearerAuth()
  @Patch('/:id/reabrir')
  async reabrirHojaRuta(
    @Body() datos: ReabrirHojaRutaDto,
    @Req() req: Request,
    @Param() param: ParamIdDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const { id: idHojaRuta } = param

    const resultado = await this.solicitudServicio.reabrirHojaRuta(
      idHojaRuta,
      datos,
      participante,
      usuarioAuditoria
    )

    return this.success(resultado, Messages.HOJA_RUTA_REABIERTA_SUCCESS)
  }
}
