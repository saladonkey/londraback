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
import { ConsultaProveidoService } from '../service/consulta'
import { JwtAuthGuard } from '../../../core/authentication/guards/jwt-auth.guard'
import { CasbinGuard } from '../../../core/authorization/guards/casbin.guard'
import { BaseController } from '../../../common/base'
import { CrearProveidoDto } from '../dto/crear-proveido.dto'
import { Request } from 'express'
import { ActualizarProveidoDto } from '../dto/actualizar-proveido.dto'
import { FiltroProveidosDto } from '../dto/filtro-proveido.dto'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'

@Controller('parametricas/proveido')
@ApiTags('Proveídos')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class ProveidoController extends BaseController {
  constructor(private consultaProveidoServicio: ConsultaProveidoService) {
    super()
  }
  @ApiOperation({ summary: 'API para recuperar el listado de proveídos' })
  @ApiBearerAuth()
  @Get()
  async listar(@Query() paginacionQueryDto: FiltroProveidosDto) {
    const result =
      await this.consultaProveidoServicio.listar(paginacionQueryDto)
    return this.successListRows(result)
  }

  @ApiOperation({
    summary: 'API para recuperar el listado de proveídos activos',
  })
  @ApiBearerAuth()
  @Get('/todos')
  async listarTodos() {
    const result = await this.consultaProveidoServicio.listarTodos()
    return this.successList(result)
  }

  @ApiOperation({ summary: 'API para agregar un proveído' })
  @ApiBearerAuth()
  @Post()
  async agregarProveido(
    @Req() req: Request,
    @Body() nombreProveido: CrearProveidoDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const respuesta = await this.consultaProveidoServicio.agregarProveido(
      nombreProveido,
      usuarioAuditoria
    )
    return this.successCreate(respuesta)
  }

  @ApiOperation({ summary: 'API para actualizar un proveído' })
  @ApiBearerAuth()
  @Patch(':id_proveido')
  async actualizarProveido(
    @Param('id_proveido') idProveido: string,
    @Req() req: Request,
    @Body() dataProveido: ActualizarProveidoDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const result = await this.consultaProveidoServicio.actualizarProveido(
      idProveido,
      dataProveido,
      usuarioAuditoria
    )
    return this.successUpdate(result)
  }

  @ApiOperation({ summary: 'API para activar un proveído' })
  @ApiBearerAuth()
  @Patch(':id/activar')
  async activarProveido(@Param('id') idProveido: string, @Req() req: Request) {
    const usuarioAuditoria = this.getUser(req)
    const result = await this.consultaProveidoServicio.activarProveido(
      idProveido,
      usuarioAuditoria
    )
    return this.successUpdate(result)
  }

  @ApiOperation({ summary: 'API para desactivar un proveído' })
  @ApiBearerAuth()
  @Patch(':id/desactivar')
  async desactivarProveido(
    @Param('id') idProveido: string,
    @Req() req: Request
  ) {
    const usuarioAuditoria = this.getUser(req)
    const result = await this.consultaProveidoServicio.desactivarProveido(
      idProveido,
      usuarioAuditoria
    )
    return this.successUpdate(result)
  }

  @ApiOperation({ summary: 'API para eliminar un proveído' })
  @ApiBearerAuth()
  @Delete(':id_proveido')
  async eliminarProveido(@Param('id_proveido') idProveido: string) {
    const result =
      await this.consultaProveidoServicio.eliminarProveido(idProveido)
    return this.successDelete(result)
  }
}
