import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common'
import {
  ApiBearerAuth,
  ApiOperation,
  ApiProperty,
  ApiTags,
} from '@nestjs/swagger'
import { BaseController } from '../../../../common/base'
import { ParamIdDto } from '../../../../common/dto/params-id.dto'
import { TransferenciaService } from '../service/transfrencias.service'
import { FiltroListaDestinatariosDto } from '../dto'
import { TransferirHojaRutaDto } from '../dto'
import { CasbinGuard } from '../../../../core/authorization/guards/casbin.guard'
import { JwtAuthGuard } from '../../../../core/authentication/guards/jwt-auth.guard'
import { Request } from 'express'
import { ApiDocSuccessCreate } from '../../../../common/decorators'
import { Messages } from '../../../../common/constants/response-messages'
import { FiltroHojasRutaDto } from '../../../correspondencia/hojas-ruta/dto'

@Controller('admin/transferencias')
@UseGuards(JwtAuthGuard, CasbinGuard)
@ApiTags('Transferencias')
export class TransferenciasController extends BaseController {
  constructor(private transferenciaServicio: TransferenciaService) {
    super()
  }

  @ApiOperation({
    summary: 'API para obtener el listado de destinatarios por rol',
  })
  @ApiBearerAuth()
  @ApiProperty({
    type: ParamIdDto,
  })
  @Get('/buscar-destinatarios')
  async listarDestinatariosPorRol(
    @Query() idQueryRolDto: FiltroListaDestinatariosDto
  ) {
    const result =
      await this.transferenciaServicio.listarDestinatariosPorRol(idQueryRolDto)
    return this.successList(result)
  }

  @ApiOperation({ summary: 'API para listar hojas de ruta por usuario' })
  @ApiBearerAuth()
  @Get('/:id')
  async listarPorGrupo(
    @Param() params: ParamIdDto,
    @Query() paginacionQueryDto: FiltroHojasRutaDto
  ) {
    const { id } = params
    const result = await this.transferenciaServicio.listarHojasRutaPorUsuario(
      id,
      paginacionQueryDto
    )
    return this.successListRows(result)
  }

  @ApiOperation({
    summary: 'API para transferir hojas de ruta',
  })
  @ApiBearerAuth()
  @ApiDocSuccessCreate('Transferencia de hojas de ruta', TransferirHojaRutaDto)
  @Post('/')
  async transferirHojaRuta(
    @Body() body: TransferirHojaRutaDto,
    @Req() req: Request
  ) {
    const usuarioAuditoria = this.getUser(req)
    const result = await this.transferenciaServicio.transferirHojaRuta(
      body,
      usuarioAuditoria
    )
    return this.success(result, Messages.HOJA_RUTA_TRANSFERENCIA_SUCCESS)
  }
}
