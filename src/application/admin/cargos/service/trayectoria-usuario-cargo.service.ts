import { Inject } from '@nestjs/common'
import { BaseService } from '../../../../common/base'
import { TrayectoriaUsuarioCargoRepository } from '../repository'
import { PaginacionQueryDto } from '../../../../common/dto/paginacion-query.dto'
import { EntityManager } from 'typeorm'
import { ParamTipoAsignacionCargo } from '../../../../common/constants/parametro.enum'

export class TrayectoriaUsuarioCargoService extends BaseService {
  constructor(
    @Inject(TrayectoriaUsuarioCargoRepository)
    private trayectoriaUsuarioCargoRepository: TrayectoriaUsuarioCargoRepository
  ) {
    super()
  }

  async listarHistoricoUsuarioCargo(
    idUsuario: string,
    paginacionQueryDto: PaginacionQueryDto
  ) {
    return await this.trayectoriaUsuarioCargoRepository.listarHistoricoUsuarioCargo(
      idUsuario,
      paginacionQueryDto
    )
  }

  async crearHistorico(
    datos: {
      idUsuario: string
      idCargo: string
      tipoAsignacion: ParamTipoAsignacionCargo
      fechaInicio: Date
      fechaFin: Date
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    return await this.trayectoriaUsuarioCargoRepository.crearHistorico(
      datos,
      usuarioAuditoria,
      transaction
    )
  }
}
