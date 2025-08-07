import {
  Controller,
  Get,
  Param,
  Query,
  SetMetadata,
  UseGuards,
} from '@nestjs/common'
import { BaseController } from '../../../common/base'
import { ApiExternoPlantillasService } from '../service'
import { JwtServicioExternoAuthGuard } from '../../../core/authentication/guards/jwt-servicio-externo-auth.guard'
import { SistemasExternosEnum } from '../../../common/constants'
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger'
import {
  CiParamsDto,
  CiteParamsDto,
  DatosSolicitudDto,
  NombreArchivoAdjuntoDto,
} from '../dto'
import {
  ErrorAdjuntoDto,
  ErrorObtenerDocumentoDto,
  ErrorVerificarDocumentoDto,
  RespuestaAdjuntoDto,
  RespuestaDocumentoDto,
  VerificarDocumentoResponseDto,
} from '../dto/response-plantillas.dto'

@SetMetadata('scope', SistemasExternosEnum.PLANTILLAS)
@Controller('externo')
@ApiTags('Plantillas')
@UseGuards(JwtServicioExternoAuthGuard)
export class ApiExternoPlantillasController extends BaseController {
  constructor(
    private apiExternoPlantillasServicio: ApiExternoPlantillasService
  ) {
    super()
  }

  @ApiOperation({
    summary: 'Verificar la existencia del documento',
  })
  @ApiOkResponse({
    description: 'Respuesta exitosa con la información del documento.',
    type: VerificarDocumentoResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'El documento consultado no se encontró.',
    type: ErrorVerificarDocumentoDto,
  })
  @Get('/verificar-documento')
  async verificarDocumento(
    @Query() params: CiteParamsDto
  ): Promise<VerificarDocumentoResponseDto> {
    this.logger.audit(
      'plantillas',
      `PLANTILLAS -> LONDRA - GET /verificar-documento`,
      { requestQuery: params }
    )

    const result = await this.apiExternoPlantillasServicio.buscarDocumento(
      params.cite
    )

    const successResult = this.success(result)

    this.logger.audit('plantillas', 'response: 200 Ok', {
      responseBody: successResult,
    })

    return successResult
  }

  @ApiOperation({
    summary: 'Obtener datos del documento',
  })
  @ApiOkResponse({ type: RespuestaDocumentoDto })
  @ApiNotFoundResponse({
    description: 'Documento no encontrado o no contiene un estado válido.',
    type: ErrorObtenerDocumentoDto,
  })
  @Get('/obtener-documento')
  async obtenerDocumento(
    @Query() datosSolicitudDto: DatosSolicitudDto
  ): Promise<RespuestaDocumentoDto> {
    this.logger.audit(
      'plantillas',
      `PLANTILLAS -> LONDRA - GET /obtener-documento`,
      { requestQuery: datosSolicitudDto }
    )

    const result =
      await this.apiExternoPlantillasServicio.obtenerDocumento(
        datosSolicitudDto
      )
    const successResult = this.success(result)

    this.logger.audit('plantillas', 'response: 200 Ok', {
      responseBody: successResult,
    })

    return successResult
  }

  @ApiOperation({
    summary: 'Obtener el archivo adjunto',
  })
  @ApiOkResponse({
    description: 'Archivo adjunto obtenido con éxito',
    type: RespuestaAdjuntoDto,
  })
  @ApiNotFoundResponse({
    description: 'Documento asociado al archivo adjunto no existe',
    type: ErrorAdjuntoDto,
  })
  @Get('/obtener-adjunto/:nombreFisico')
  async obtenerArchivoAdjunto(
    @Param() params: NombreArchivoAdjuntoDto,
    @Query() ciParamsDto: CiParamsDto
  ): Promise<RespuestaAdjuntoDto> {
    const { nombreFisico } = params

    this.logger.audit(
      'plantillas',
      `PLANTILLAS -> LONDRA - GET /obtener-adjunto/:nombreFisico`,
      { requestParams: params, requestQuery: ciParamsDto }
    )

    const result =
      await this.apiExternoPlantillasServicio.obtenerArchivoAdjunto(
        nombreFisico,
        ciParamsDto.ci
      )

    const successResult = this.success(result)

    this.logger.audit('plantillas', 'response: 200 Ok', {
      responseBody: successResult,
    })

    return successResult
  }
}
