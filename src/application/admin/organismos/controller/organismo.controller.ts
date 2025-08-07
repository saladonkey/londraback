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
import {
  FiltrosListarOrganismosDto,
  ActualizarOrganismoDto,
  CrearOrganismoDto,
} from '../dto'
import { ParamIdDto } from '../../../../common/dto/params-id.dto'
import { Messages } from '../../../../common/constants/response-messages'
import { OrganismoService } from '../service'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { CustomThrottlerGuard } from '../../../../core/authentication/guards/throttler-custom.guard'

@Controller('admin/organigrama')
@ApiTags('Organismo')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class OrganismoController extends BaseController {
  constructor(private organismoServicio: OrganismoService) {
    super()
  }
  @ApiOperation({ summary: 'API para recuperar organismos' })
  @ApiBearerAuth()
  @Get('/')
  async listarOrganismos(
    @Query() paginacionQueryDto: FiltrosListarOrganismosDto
  ) {
    const result = await this.organismoServicio.listar(paginacionQueryDto)
    return this.successListRows(result)
  }

  @ApiOperation({ summary: 'API para recuperar unidades organizacionales' })
  @ApiBearerAuth()
  @Get('/unidades-organizacionales')
  async listaDeOrganismosBusqueda(
    @Query() paginacionQueryDto: FiltrosListarOrganismosDto
  ) {
    const result =
      await this.organismoServicio.listarUnidadesOrganizacionales(
        paginacionQueryDto
      )
    return this.successListRows(result)
  }

  @ApiOperation({
    summary: 'API para recuperar organismos para aplicar filtros',
  })
  @ApiBearerAuth()
  @Get('/unidades-organizacionales/filtros')
  async listarOrganismosParaAplicarFiltros(
    @Query('idRegional') idRegional: string
  ) {
    const result =
      await this.organismoServicio.listarOrganismosParaAplicarFiltros(
        idRegional
      )
    return this.successListRows([result, result.length])
  }

  @ApiOperation({ summary: 'API para crear un organismo' })
  @ApiBearerAuth()
  @Post('/')
  async crearOrganismo(@Req() req: Request, @Body() datos: CrearOrganismoDto) {
    const usuarioAuditoria = this.getUser(req)
    const result = await this.organismoServicio.crearOrganismo(
      datos,
      usuarioAuditoria
    )
    return this.successCreate(result)
  }

  @ApiOperation({ summary: 'API para actualizar un organismo' })
  @ApiBearerAuth()
  @Patch('/:id')
  async actualizarDatos(
    @Req() req: Request,
    @Param() params: ParamIdDto,
    @Body() organismoDto: ActualizarOrganismoDto
  ) {
    const { id: idOrganismo } = params
    const usuarioAuditoria = this.getUser(req)
    const result = await this.organismoServicio.actualizarDatos(
      idOrganismo,
      organismoDto,
      usuarioAuditoria
    )

    return this.successUpdate(result)
  }

  @ApiOperation({ summary: 'API para activar un organismo' })
  @ApiBearerAuth()
  @Patch('/:id/organismo/activacion')
  async activar(@Req() req: Request, @Param() params: ParamIdDto) {
    const { id: idOrganismo } = params
    const usuarioAuditoria = this.getUser(req)
    const result = await this.organismoServicio.activar(
      idOrganismo,
      usuarioAuditoria
    )
    return this.successUpdate(result, Messages.ORGANISMO_SUCCESS_ACTIVE)
  }

  @ApiOperation({ summary: 'API para inactivar un organismo' })
  @ApiBearerAuth()
  @UseGuards(CustomThrottlerGuard)
  @Patch('/:id/organismo/inactivacion')
  async inactivar(@Req() req: Request, @Param() params: ParamIdDto) {
    const { id: idOrganismo } = params
    const usuarioAuditoria = this.getUser(req)
    const { contadorOrganismosActivos, result } =
      await this.organismoServicio.inactivar(idOrganismo, usuarioAuditoria)

    const mensaje = construirMensajeInactivacion(
      contadorOrganismosActivos
    ) as Messages

    return this.successUpdate(result, mensaje)
  }

  @ApiOperation({ summary: 'API para listar un organismo' })
  @ApiBearerAuth()
  @Get('/vista')
  async listarOrganigrama() {
    const result = await this.organismoServicio.listarOrganigrama()
    return this.successList(result)
  }
}

const construirMensajeInactivacion = (contador: number): string => {
  if (contador === 0) {
    return `Se inactivó la unidad organizacional exitosamente.`
  } else {
    return `Se inactivó la unidad organizacional y sus dependencias exitosamente.`
  }
}
