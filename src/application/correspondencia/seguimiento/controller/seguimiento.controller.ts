import { Controller, Get, Param, Query, Req, UseGuards } from '@nestjs/common'
import { BaseController } from '../../../../common/base'
import {
  SeguimientoDocumentoService,
  SeguimientoHojaRutaService,
} from '../services'
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger'
import { ParamIdDto } from '../../../../common/dto/params-id.dto'
import {
  ConsultaHojaRutaDto,
  FiltroSeguimientoHojaRutaDto,
  DetalleSeguimientoDocumentoDto,
  DetalleSeguimientoSolicitud,
} from '../dto'
import { Request } from 'express'
import { ApiDocSuccess } from '../../../../common/decorators/apidoc.decorator'
import { TipoParticipanteDto } from '../../bandeja-documentos/dto'
import { RecaptchaGuard } from '../../../../core/authentication/guards/recaptcha.guards'
import { JwtAuthGuard } from '../../../../core/authentication/guards/jwt-auth.guard'
import { CasbinGuard } from '../../../../core/authorization/guards/casbin.guard'

@Controller('seguimiento')
export class SeguimientoController extends BaseController {
  constructor(
    private seguimientoHojaRutaServicio: SeguimientoHojaRutaService,
    private seguimientoDocumentoServicio: SeguimientoDocumentoService
  ) {
    super()
  }

  @ApiOperation({
    summary:
      'API para mostrar el seguimiento público de una hoja de ruta - Para el PÚBLICO EN GENERAL',
  })
  @UseGuards(RecaptchaGuard)
  @Get('/hojas-ruta')
  async seguimientoHojasRutaPublico(
    @Query() citeHojaRuta: ConsultaHojaRutaDto
  ) {
    const result =
      await this.seguimientoHojaRutaServicio.seguimientoHojaRutaPublico(
        citeHojaRuta.cite
      )
    return this.success(result)
  }

  @ApiOperation({
    summary:
      'API para mostrar el seguimiento de una hoja de ruta - Para el FUNCIONARIO',
  })
  @ApiBearerAuth()
  @Get('/hojas-ruta/:id')
  @UseGuards(JwtAuthGuard, CasbinGuard)
  async seguimientoHojaRutaFuncionario(
    @Req() req: Request,
    @Param() param: ParamIdDto,
    @Query() query: FiltroSeguimientoHojaRutaDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const { id: idHojaRuta } = param

    const result =
      await this.seguimientoHojaRutaServicio.seguimientoHojaRutaFuncionario(
        idHojaRuta,
        query,
        participante,
        usuarioAuditoria
      )

    return this.success(result)
  }

  @ApiOperation({
    summary:
      'API para mostrar el seguimiento de una solicitud - Para el CIUDADANO',
  })
  @ApiBearerAuth()
  @ApiDocSuccess(
    'Respuesta del seguimiento de una solicitud ingresada por ventanilla digital',
    DetalleSeguimientoSolicitud
  )
  @Get('/solicitudes/:id')
  @UseGuards(JwtAuthGuard, CasbinGuard)
  async seguimientoHojaRutaCiudadano(
    @Req() req: Request,
    @Param() param: ParamIdDto,
    @Query() query: TipoParticipanteDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const { id: idHojaRuta } = param

    const participante = this.getParticipante(req)

    const result =
      await this.seguimientoHojaRutaServicio.seguimientoHojaRutaCiudadano(
        idHojaRuta,
        query,
        participante,
        usuarioAuditoria
      )

    return this.success(result)
  }

  @ApiOperation({ summary: 'API que obtiene el seguimiento de un documento' })
  @ApiBearerAuth()
  @ApiDocSuccess(
    'Obtiene el detalle de seguimiento de un documento',
    DetalleSeguimientoDocumentoDto
  )
  @Get('/documentos/:id')
  @UseGuards(JwtAuthGuard, CasbinGuard)
  async obtenerSeguimientoDocumento(
    @Req() req: Request,
    @Param() params: ParamIdDto,
    @Query() filtro: TipoParticipanteDto
  ) {
    const { id: idDocumento } = params
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const resultado =
      await this.seguimientoDocumentoServicio.obtenerSeguimientoDocumento(
        idDocumento,
        filtro,
        participante,
        usuarioAuditoria
      )
    return this.success(resultado)
  }
}
