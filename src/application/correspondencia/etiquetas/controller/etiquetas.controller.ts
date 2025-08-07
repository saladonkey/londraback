import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common'
import { BaseController } from '../../../../common/base'
import { JwtAuthGuard } from '../../../../core/authentication/guards/jwt-auth.guard'
import { CasbinGuard } from '../../../../core/authorization/guards/casbin.guard'
import { Request } from 'express'
import { EtiquetasService } from '../service'
import { CrearEtiquetaDto, ModificarEtiquetaDto } from '../dto'
import { ParamIdDto } from '../../../../common/dto/params-id.dto'
import { Messages } from '../../../../common/constants/response-messages'

@Controller('etiquetas')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class EtiquetasController extends BaseController {
  constructor(private etiquetasServicio: EtiquetasService) {
    super()
  }

  @Get('/')
  async listarPorUsuario(@Req() req: Request) {
    const usuarioAuditoria = this.getUser(req)
    const rolAuditoria = this.getRol(req)
    const result = await this.etiquetasServicio.listarPorUsuario(
      usuarioAuditoria,
      rolAuditoria
    )
    return this.success(result)
  }

  @Put('/:id')
  async modificarEtiqueta(
    @Req() req: Request,
    @Param() params: ParamIdDto,
    @Body() datos: ModificarEtiquetaDto
  ) {
    const usuarioAuditoria = this.getUser(req)
    const result = await this.etiquetasServicio.modificarEtiqueta(
      params.id,
      datos,
      usuarioAuditoria
    )
    return this.successUpdate(result, Messages.ETIQUETA_MODIFICADA)
  }

  @Post('/')
  async crearEtiqueta(@Req() req: Request, @Body() datos: CrearEtiquetaDto) {
    const usuarioAuditoria = this.getUser(req)
    const rol = this.getRol(req)
    const result = await this.etiquetasServicio.crearEtiqueta(
      datos,
      rol,
      usuarioAuditoria
    )
    return this.successCreate(result, Messages.ETIQUETA_CREADA)
  }

  @Delete('/:id')
  async eliminarEtiqueta(@Req() req: Request, @Param() params: ParamIdDto) {
    const usuarioAuditoria = this.getUser(req)
    const result = await this.etiquetasServicio.eliminarEtiqueta(
      params.id,
      usuarioAuditoria
    )
    return {
      finalizado: true,
      mensaje: result,
    }
  }
}
