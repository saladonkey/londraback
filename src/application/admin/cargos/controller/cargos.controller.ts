import {
  BadRequestException,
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
import { BaseController } from '../../../../common/base'
import { JwtAuthGuard } from '../../../../core/authentication/guards/jwt-auth.guard'
import { CasbinGuard } from '../../../../core/authorization/guards/casbin.guard'
import {
  FiltrosListarCargosDto,
  ActualizarCargoDto,
  CrearCargoDto,
} from '../dto'
import { Request } from 'express'
import { ParamIdDto } from '../../../../common/dto/params-id.dto'
import { CargoService } from '../service'
import { Messages } from '../../../../common/constants/response-messages'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'

@Controller('admin/cargos')
@ApiTags('Cargos')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class CargosController extends BaseController {
  constructor(private cargoServicio: CargoService) {
    super()
  }
  @ApiOperation({ summary: 'API para recuperar cargos' })
  @ApiBearerAuth()
  @Get('/')
  async listarCargos(@Query() paginacionQueryDto: FiltrosListarCargosDto) {
    const { numeroAsignacion } = paginacionQueryDto
    if (numeroAsignacion) {
      if (!(Number.isInteger(numeroAsignacion) || numeroAsignacion > 0)) {
        throw new BadRequestException(
          'El número de asignación debe ser un entero positivo.'
        )
      }
    }
    const result = await this.cargoServicio.listarCargos(paginacionQueryDto)
    return this.successListRows(result)
  }

  @ApiOperation({ summary: 'API para listar cargos para aplicar filtros' })
  @ApiBearerAuth()
  @Get('/filtros')
  async listarCargosParaAplicarFiltros(
    @Query('idRegional') idRegional: string
  ) {
    const result =
      await this.cargoServicio.listarCargosParaAplicarFiltros(idRegional)
    return this.successListRows([result, result.length])
  }

  @ApiOperation({ summary: 'API para crear un cargo' })
  @ApiBearerAuth()
  @Post('/')
  async crearCargo(@Req() req: Request, @Body() datos: CrearCargoDto) {
    const usuarioAuditoria = this.getUser(req)
    const result = await this.cargoServicio.crearCargo(datos, usuarioAuditoria)
    return this.successCreate(result, Messages.SUCCESS_CREATE_CARGO)
  }

  @ApiOperation({ summary: 'API para actualizar un cargo' })
  @ApiBearerAuth()
  @Patch(':id')
  async actualizarCargo(
    @Req() req: Request,
    @Param() params: ParamIdDto,
    @Body() datos: ActualizarCargoDto
  ) {
    const { id: idCargo } = params
    const usuarioAuditoria = this.getUser(req)
    const result = await this.cargoServicio.actualizarCargo(
      idCargo,
      datos,
      usuarioAuditoria
    )
    return this.successUpdate(result, Messages.SUCCESS_UPDATE_CARGO)
  }

  @ApiOperation({ summary: 'API para activar un cargo' })
  @ApiBearerAuth()
  @Patch('/:id/activacion')
  async activar(@Req() req: Request, @Param() params: ParamIdDto) {
    const { id: idCargo } = params
    const usuarioAuditoria = this.getUser(req)
    const result = await this.cargoServicio.activarCargo(
      idCargo,
      usuarioAuditoria
    )
    return this.successUpdate(result, Messages.CARGO_ACTIVE)
  }

  @ApiOperation({ summary: 'API para inactivar un cargo' })
  @ApiBearerAuth()
  @Patch('/:id/inactivacion')
  async inactivar(@Req() req: Request, @Param() params: ParamIdDto) {
    const { id: idCargo } = params
    const usuarioAuditoria = this.getUser(req)
    const result = await this.cargoServicio.inactivarCargo(
      idCargo,
      usuarioAuditoria
    )
    return this.successUpdate(result, Messages.CARGO_INACTIVE)
  }
}
