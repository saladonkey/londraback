import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common'
import { BaseController } from '../../../../common/base'
import {
  FiltroHojasRutaDto,
  ListarSolicitudRespuestaDto,
} from '../../hojas-ruta/dto'
import {
  CrearSolicitudCiudadanoDto,
  DetalleSolicitudDto,
  ModificarSolicitudCiudadanoDto,
} from '../dto'
import { SolicitudCiudadanoService } from '../service'
import { Request } from 'express'
import { JwtAuthGuard } from '../../../../core/authentication/guards/jwt-auth.guard'
import {
  ApiDocSuccessCreate,
  ApiDocSuccessList,
} from '../../../../common/decorators'
import { CasbinGuard } from '../../../../core/authorization/guards/casbin.guard'
import { ApiDocSuccess } from '../../../../common/decorators/apidoc.decorator'
import { ParamIdDto } from '../../../../common/dto/params-id.dto'
import { OidcAccessToken } from '../../../../core/authentication/decorator/oidc-access-token.decorator'
import { TipoParticipanteDto } from '../../bandeja-documentos/dto'
import { DatosPlantillaDocumentoDto } from '../../documentos/dto'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { OrigenUploadFile } from '../../../storage/dto/subir-archivos.dto'
import { SetRequestTimeout } from '../../../../common/interceptors'
import { PdfService } from '../../../../common/lib/pdf.service'

@Controller('solicitudes-ciudadano')
@ApiTags('Solicitudes ciudadano')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class SolicitudCiudadanoController extends BaseController {
  constructor(private solicitudCiudadanoServicio: SolicitudCiudadanoService) {
    super()
  }

  @ApiOperation({
    summary: 'API para recuperar las solicitudes para ventanilla digital',
  })
  @ApiBearerAuth()
  @ApiDocSuccessList(
    'Lista la bandeja de solicitudes del Ciudadano para Ventanilla Digital',
    ListarSolicitudRespuestaDto
  )
  @Get('/')
  async listarBandejaSolicitudesCiudadano(
    @Req() req: Request,
    @Query() filtro: FiltroHojasRutaDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const resultado =
      await this.solicitudCiudadanoServicio.listarHojasRutaPendientes(
        filtro,
        participante,
        usuarioAuditoria
      )
    return this.successListRows(resultado) // datos: { filas: [], total: 0 }
  }

  @ApiOperation({
    summary: 'API para listar las solicitudes atendidas del ciudadano',
  })
  @ApiBearerAuth()
  @Get('/atendidas')
  async listarBandejaSolicitudesAtendidasCiudadano(
    @Req() req: Request,
    @Query() filtro: FiltroHojasRutaDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const resultado =
      await this.solicitudCiudadanoServicio.listarHojasRutaAtendidas(
        filtro,
        participante,
        usuarioAuditoria
      )
    return this.successListRows(resultado)
  }

  @ApiOperation({ summary: 'API para crear una solicitud del ciudadano' })
  @ApiBearerAuth()
  @ApiDocSuccessCreate(
    'Respuesta de la creación de una solicitud',
    CrearSolicitudCiudadanoDto
  )
  @Post('/')
  @SetRequestTimeout(PdfService.TIMEOUT_TO_CREATE_PDF_IN_SECONDS)
  async crearSolicitudCiudadano(
    @Req() req: Request,
    @Body() datos: CrearSolicitudCiudadanoDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const rolAuditoria = this.getRol(req)
    const resultado = await this.solicitudCiudadanoServicio.crearSolicitud(
      datos,
      OrigenUploadFile.VENTANILLA_DIGITAL,
      participante,
      usuarioAuditoria,
      rolAuditoria
    )
    return this.successCreate(resultado)
  }

  @ApiOperation({ summary: 'API para modificar una solicitud de un ciudadano' })
  @ApiBearerAuth()
  @Put('/:id')
  @SetRequestTimeout(PdfService.TIMEOUT_TO_CREATE_PDF_IN_SECONDS)
  async modificarSolicitudCiudadano(
    @Req() req: Request,
    @Body() datos: ModificarSolicitudCiudadanoDto,
    @Param() param: ParamIdDto
  ) {
    const { id: idHojaRuta } = param
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const rolAuditoria = this.getRol(req)
    const resultado = await this.solicitudCiudadanoServicio.modificarSolicitud(
      idHojaRuta,
      datos,
      participante,
      usuarioAuditoria,
      rolAuditoria
    )
    return this.successUpdate(resultado)
  }

  @ApiOperation({ summary: 'API para eliminar la solicitud de un ciudadano' })
  @ApiBearerAuth()
  @Delete('/:id')
  async eliminarSolicitudCiudadano(
    @Req() req: Request,
    @Param() param: ParamIdDto,
    @Body() datos: TipoParticipanteDto
  ) {
    const { id: idHojaRuta } = param

    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)

    const resultado = await this.solicitudCiudadanoServicio.eliminarSolicitud(
      idHojaRuta,
      datos.realizarAccionComo,
      participante,
      usuarioAuditoria
    )

    return this.successDelete(resultado)
  }

  @ApiOperation({ summary: 'API para obtener la plantilla de una solicitud' })
  @ApiBearerAuth()
  @ApiDocSuccess(
    'Respuesta de la plantilla de solicitud',
    DatosPlantillaDocumentoDto
  )
  @Get('/obtener-plantilla')
  async obtenerPlantilla(@Req() req: Request) {
    const rolAuditoria = this.getRol(req)
    const resultado =
      await this.solicitudCiudadanoServicio.obtenerPlantillaSolicitudCiudadano(
        rolAuditoria
      )
    return this.success(resultado)
  }

  @ApiOperation({ summary: 'API para recuperar el detalle de una solicitud' })
  @ApiBearerAuth()
  @ApiDocSuccess('Respuesta del detalle de una solicitud', DetalleSolicitudDto)
  @Get('/:id')
  async obtenerDetalleSolicitudCiudadano(
    @Req() req: Request,
    @Param() param: ParamIdDto
  ) {
    const { id: idHojaRuta } = param
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const resultado = await this.solicitudCiudadanoServicio.obtenerDetalle(
      idHojaRuta,
      participante,
      usuarioAuditoria
    )
    return this.success(resultado)
  }

  @ApiOperation({
    summary: 'API para esperar la respuesta al envio de la solicitud',
  })
  @ApiBearerAuth()
  @Get('/:id/enviar')
  @SetRequestTimeout(PdfService.TIMEOUT_TO_CREATE_PDF_IN_SECONDS)
  async enviarSolicitudCiudadano(
    @Req() req: Request,
    @Param() param: ParamIdDto,
    @OidcAccessToken() accessToken: string
  ) {
    const { id: idHojaRuta } = param
    const usuarioAuditoria = this.getUser(req)
    const participante = this.getParticipante(req)
    const rolAuditoria = this.getRol(req)
    const respuesta = await this.solicitudCiudadanoServicio.enviarSolicitud(
      idHojaRuta,
      OrigenUploadFile.VENTANILLA_DIGITAL,
      participante,
      usuarioAuditoria,
      accessToken,
      rolAuditoria
    )
    return this.success(respuesta)
  }

  @ApiOperation({
    summary: 'API para obtener el resultado de la solicitud del ciudadano',
  })
  @ApiBearerAuth()
  @Get('/:id/resultado')
  async obtenerResultadoSolicitudCiudadano(
    @Req() req: Request,
    @Param() param: ParamIdDto
  ) {
    const { id: idHojaRuta } = param
    const usuarioAuditoria = this.getUser(req)
    const respuesta =
      await this.solicitudCiudadanoServicio.resultadoEnviarSolicitud(
        idHojaRuta,
        usuarioAuditoria
      )
    return this.success(respuesta)
  }
}
