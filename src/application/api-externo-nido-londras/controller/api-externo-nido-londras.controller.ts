import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Query,
  Res,
  SetMetadata,
  UseFilters,
  UseGuards,
} from '@nestjs/common'
import { BaseController } from '../../../common/base'
import { ApiExternoNidoLondrasService } from '../service'
import {
  CodigosRespuestaLondraEnum,
  SistemasExternosEnum,
  STORAGE_NFS_PATH_ADJUNTOS,
  STORAGE_NFS_PATH_DOCUMENTOS,
} from '../../../common/constants'
import path from 'path'
import { Response } from 'express'
import { ApiOperation, ApiTags } from '@nestjs/swagger'
import {
  FiltroDescargarArchivoNidoDto,
  FiltroListaHojasRutaNidoDto,
  FiltroSeguimientoNidoDto,
  RecepcionarSolicitudNidoDto,
  RespuestaRecepcionSolicitudNidoDto,
  RespuestaSeguimientoNidoDto,
} from '../dto'
import {
  ApiDocSuccessListNido,
  ApiDocSuccessNido,
} from '../../../common/decorators/apidoc.decorator'
import { RespuestaDocumentoSalidaDto } from '../../correspondencia/bandeja-documentos/dto'
import { RespuestaListaHojasRutaNidoDto } from '../dto'
import { ParamTipoArchivo } from '../dto/filtro-descarga-archivo-nido.dto'
import { JwtNidoLondrasAuthGuard } from '../../../core/authentication/guards/jwt-nido-londras-auth.guard '
import { NidoLondrasExceptionFilter } from '../../../common/filters'

@SetMetadata('scope', SistemasExternosEnum.NIDO_LONDRAS)
@UseFilters(NidoLondrasExceptionFilter)
@Controller('externo')
@UseGuards(JwtNidoLondrasAuthGuard)
@ApiTags('Nido Londras')
export class ApiExternoNidoLondrasController extends BaseController {
  constructor(
    private apiExternoNidoLondrasServicio: ApiExternoNidoLondrasService
  ) {
    super()
  }

  @ApiOperation({
    summary: 'Recepciona una solicitud externa',
  })
  @ApiDocSuccessNido(
    'Recepciona una solicitud externa y devuelve información de la nueva hoja de ruta',
    [CodigosRespuestaLondraEnum.SOLICITUD_RECEPCIONADA],
    RespuestaRecepcionSolicitudNidoDto
  )
  @Post('/recepcion')
  @HttpCode(200)
  async recepcionarSolicitudNido(@Body() body: RecepcionarSolicitudNidoDto) {
    this.logger.audit('nido_londras', `NIDO -> LONDRA - POST /recepcion`, {
      requestBody: body,
    })

    const result =
      await this.apiExternoNidoLondrasServicio.recepcionarSolicitudNido(body)
    const successResult = this.successNido(
      CodigosRespuestaLondraEnum.SOLICITUD_RECEPCIONADA,
      result
    )

    this.logger.audit('nido_londras', 'response: 201 Created', {
      responseBody: successResult,
    })

    return successResult
  }

  @ApiOperation({
    summary: 'Actualiza el estado de una solicitud externa',
  })
  @ApiDocSuccessNido(
    'Servicio utilizado para finalizar el flujo de una solicitud enviada a otra entidad',
    [CodigosRespuestaLondraEnum.SOLICITUD_ENTREGADA]
  )
  @Post('/actualizarEstadoTransaccion')
  @HttpCode(200)
  async actualizarEstadoSolicitudNido(
    @Body() body: RespuestaDocumentoSalidaDto
  ) {
    this.logger.audit(
      'nido_londras',
      `NIDO -> LONDRA - POST /actualizarEstadoTransaccion`,
      { requestBody: body }
    )

    const result =
      await this.apiExternoNidoLondrasServicio.actualizarEstadoSolicitudNido(
        body
      )

    const successResult = this.successNido(
      CodigosRespuestaLondraEnum.SOLICITUD_ENTREGADA,
      result
    )

    this.logger.audit('nido_londras', 'response: 201 Created', {
      responseBody: successResult,
    })

    return successResult
  }

  @ApiOperation({
    summary: 'Devuelve información de una solicitud externa',
  })
  @Get('/consulta')
  @ApiDocSuccessNido(
    'Servicio para consultar el estado en el que se encuentra una determinada solicitud externa',
    [CodigosRespuestaLondraEnum.CONSULTA_EXITOSA],
    RespuestaSeguimientoNidoDto
  )
  async obtenerSeguimientoParaNido(@Query() query: FiltroSeguimientoNidoDto) {
    this.logger.audit('nido_londras', `NIDO -> LONDRA - GET /consulta`, {
      requestQuery: query,
    })

    const result =
      await this.apiExternoNidoLondrasServicio.armarSeguimientoParaNido(query)

    const successResult = this.successNido(
      CodigosRespuestaLondraEnum.CONSULTA_EXITOSA,
      result
    )

    this.logger.audit('nido_londras', 'response: 200 Ok', {
      responseBody: successResult,
    })

    return successResult
  }

  @ApiOperation({
    summary: 'Descarga el archivo PDF para una solicitud externa',
  })
  @ApiDocSuccessNido(
    `<div>
      <p>Servicio para descargar el archivo PDF del documento principal y los adjuntos</p>
      <ul>
        <li><p>Si la consulta es <strong>EXITOSA</strong> devuelve <code>Content-Type = application/pdf</code> (archivo binario)</p></li>
        <li><p>Si la consulta es <strong>FALLIDA</strong> devuelve <code>Content-Type = application/json; charset=utf-8</code></p></li>
      </ul>
    </div>
    `,
    []
  )
  @Get('/archivo')
  async descargarArchivoNido(
    @Query() query: FiltroDescargarArchivoNidoDto,
    @Res() res: Response
  ) {
    this.logger.audit('nido_londras', `NIDO -> LONDRA - GET /archivo`, {
      requestQuery: query,
    })

    const nombreFisico =
      await this.apiExternoNidoLondrasServicio.descargarArchivoNido(query)
    const tipoArchivo = {
      [ParamTipoArchivo.ArchivoPrincipal]: STORAGE_NFS_PATH_DOCUMENTOS,
      [ParamTipoArchivo.ArchivoAdjunto]: STORAGE_NFS_PATH_ADJUNTOS,
    }

    this.logger.audit('nido_londras', 'response: 200 Ok', {
      archivo: nombreFisico,
    })
    const rutaArchivo = path.resolve(tipoArchivo[query.tipo], nombreFisico)
    return await this.successFileNido(res, rutaArchivo)
  }

  // LISTA DE BANDEJA DE SOLICITUD
  @ApiOperation({
    summary: 'Lista las solicitudes externas',
  })
  @ApiDocSuccessListNido(
    'Servicio que devuelve una lista de solicitudes externas utilizando filtros de búsqueda',
    [CodigosRespuestaLondraEnum.CONSULTA_EXITOSA],
    RespuestaListaHojasRutaNidoDto
  )
  @Get('/lista-hojas-ruta')
  async obtenerBandejaSolicitudesNido(
    @Query() query: FiltroListaHojasRutaNidoDto
  ) {
    this.logger.audit(
      'nido_londras',
      `NIDO -> LONDRA - GET /lista-hojas-ruta`,
      { requestQuery: query }
    )

    const result =
      await this.apiExternoNidoLondrasServicio.obtenerBandejaSolicitudesNido(
        query
      )

    const successResult = this.successListRowsNido(
      CodigosRespuestaLondraEnum.CONSULTA_EXITOSA,
      result
    )

    this.logger.audit('nido_londras', 'response: 200 Ok', {
      responseBody: successResult,
    })

    return successResult
  }
}
