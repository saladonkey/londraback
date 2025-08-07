import { Controller, Get, Query, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../../../../core/authentication/guards/jwt-auth.guard'
import { CasbinGuard } from '../../../../core/authorization/guards/casbin.guard'
import { BaseController } from '../../../../common/base'
import { AsignacionService } from '../service'
import { ParamTipoAsignacionCargo } from '../../../../common/constants/parametro.enum'

@Controller('admin/asignacion')
@UseGuards(JwtAuthGuard, CasbinGuard)
export class AsignacionController extends BaseController {
  constructor(private asignacionServicio: AsignacionService) {
    super()
  }

  @Get('/gestores-disponibles')
  async listarGestoresDisponibles(
    @Query('idUsuario') idUsuario: string,
    @Query('soloGestorSalida') soloGestorSalida: boolean,
    @Query('soloGestorCorrespondencia') soloGestorCorrespondencia: boolean
  ) {
    const result = await this.asignacionServicio.listarGestoresDisponibles(
      idUsuario,
      soloGestorSalida,
      soloGestorCorrespondencia
    )
    return this.successListRows([result, result.length])
  }

  @Get('/ventanillas-disponibles')
  async listarVentanillasDisponibles(@Query('idUsuario') idUsuario: string) {
    const result =
      await this.asignacionServicio.listarVentanillasDisponibles(idUsuario)
    return this.successListRows([result, result.length])
  }

  @Get('/cargos-disponibles-para-secretario')
  async listarCargosDisponiblesParaSecretario(
    @Query('idUsuario') idUsuario: string
  ) {
    const result =
      await this.asignacionServicio.listarCargosDisponiblesParaSecretario(
        idUsuario
      )
    return this.successListRows([result, result.length])
  }

  @Get('/cargos-disponibles-para-funcionario')
  async listarCargosDisponiblesParaFuncionario(
    @Query('idUsuario') idUsuario: string,
    @Query('idRegional') idRegional: string,
    @Query('tipoAsignacion') tipoAsignacion: ParamTipoAsignacionCargo
  ) {
    const result =
      await this.asignacionServicio.listarCargosDisponiblesParaFuncionario(
        idUsuario,
        idRegional,
        tipoAsignacion
      )
    return this.successListRows([result, result.length])
  }

  @Get('/organismos-disponibles-para-comision')
  async listarOrganismosDisponiblesParaComision(
    @Query('idUsuario') idUsuario: string,
    @Query('idRegional') idRegional: string
  ) {
    const result =
      await this.asignacionServicio.listarOrganismosDisponiblesParaComision(
        idUsuario,
        idRegional
      )
    return this.successListRows([result, result.length])
  }

  @Get('/regionales-disponibles')
  async listarRegionalesDisponibles() {
    const result = await this.asignacionServicio.listarRegionalesDisponibles()
    return this.successListRows([result, result.length])
  }

  @Get('/roles-disponibles')
  async listarRolesDisponibles(@Query('idUsuario') idUsuario: string) {
    const result =
      await this.asignacionServicio.listarRolesDisponibles(idUsuario)
    return this.successListRows([result, result.length])
  }
}
