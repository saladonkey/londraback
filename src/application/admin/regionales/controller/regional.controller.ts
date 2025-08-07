import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common'
import { JwtAuthGuard } from '../../../../core/authentication/guards/jwt-auth.guard'
import { CasbinGuard } from '../../../../core/authorization/guards/casbin.guard'
import { BaseController } from '../../../../common/base'
import { Request } from 'express'
import { CrearRegionalDto } from '../dto'
import { RegionalService } from '../service'
import { ActualizarRegionalDto } from '../dto/crear-regional.dto'
import { RegionalesIdDto } from '../dto/regionales-id.dto'
import { ParamIdDto } from '../../../../common/dto/params-id.dto'
import { FiltrosRegionalDto } from '../dto/filtro-regional.dto'
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger'
import {
  ApiDocSuccessCreate,
  ApiDocSuccessList,
  ApiDocSuccessUpdate,
} from '../../../../common/decorators'
import {
  CreacionRespuestaDto,
  ListaColoresRegionalRespuestaDto,
  ListaRegionalesRespuestaDto,
} from '../dto/respuesta/respuesta-regionales.dto'

@Controller('admin/regional')
@UseGuards(JwtAuthGuard, CasbinGuard)
@ApiTags('Regionales')
export class RegionalController extends BaseController {
  constructor(private regionalServicio: RegionalService) {
    super()
  }

  @ApiOperation({ summary: 'API para listar regionales' })
  @ApiBearerAuth()
  @ApiDocSuccessList('Lista de regionales', ListaRegionalesRespuestaDto)
  @Get('/')
  async listar(@Query() paginacionQueryDto: FiltrosRegionalDto) {
    const result = await this.regionalServicio.listar(paginacionQueryDto)
    return this.successListRows(result)
  }

  @ApiOperation({ summary: 'API para listar sin truncamiento de nombre' })
  @ApiBearerAuth()
  @Get('listar/truncar-nombre')
  async listarConSinTruncamientoNombre() {
    const result =
      await this.regionalServicio.listarConSinTruncamientoNombre(true)
    return this.successList(result)
  }

  @ApiOperation({ summary: 'API para crear una nueva regional' })
  @ApiBearerAuth()
  @ApiDocSuccessCreate('Creación de una nueva regional', CreacionRespuestaDto)
  @Post('/')
  async crearRegional(@Req() req: Request, @Body() datos: CrearRegionalDto) {
    const usuarioAuditoria = this.getUser(req)
    const result = await this.regionalServicio.crearRegional(
      datos,
      usuarioAuditoria
    )
    return this.successCreate(result)
  }

  @ApiOperation({ summary: 'API para actualizar una regional' })
  @ApiBearerAuth()
  @ApiDocSuccessUpdate('Actualización de las regionales creadas')
  @ApiParam({
    description: 'id de la regional',
    required: true,
    example: '1',
    name: 'id',
  })
  @Patch('/:id')
  async actualizar(
    @Param() params: ParamIdDto,
    @Req() req: Request,
    @Body() regionalDto: ActualizarRegionalDto
  ) {
    const { id: idRegional } = params
    const usuarioAuditoria = this.getUser(req)
    const result = await this.regionalServicio.actualizarRegional(
      idRegional,
      regionalDto,
      usuarioAuditoria
    )
    return this.successUpdate(result)
  }

  @ApiOperation({ summary: 'API para activar una regional' })
  @ApiBearerAuth()
  @ApiDocSuccessUpdate('Activación de la regional publicada')
  @ApiParam({
    description: 'id de la regional',
    required: true,
    example: '1',
    name: 'id',
  })
  @Patch('/:id/activacion')
  async activar(@Req() req: Request, @Param() params: RegionalesIdDto) {
    const { id: idRegional } = params
    const usuarioAuditoria = this.getUser(req)
    const result = await this.regionalServicio.activar(
      idRegional,
      usuarioAuditoria
    )
    return this.successUpdate(result)
  }

  @ApiOperation({ summary: 'API para inactivar una regional' })
  @ApiBearerAuth()
  @ApiDocSuccessUpdate('Inactivación de la regional publicada')
  @ApiParam({
    description: 'id de la regional',
    required: true,
    example: '1',
    name: 'id',
  })
  @Patch('/:id/inactivacion')
  async inactivar(@Req() req: Request, @Param() params: RegionalesIdDto) {
    const { id: idRegional } = params
    const usuarioAuditoria = this.getUser(req)
    const result = await this.regionalServicio.inactivar(
      idRegional,
      usuarioAuditoria
    )
    return this.successUpdate(result)
  }

  @ApiOperation({ summary: 'API para recuperar colores' })
  @ApiBearerAuth()
  @ApiDocSuccessList(
    'Lista de colores disponibles',
    ListaColoresRegionalRespuestaDto
  )
  @Get('/colores')
  async listarColoresDisponibles() {
    const result = await this.regionalServicio.listarColores()
    return this.successList(result)
  }
}
