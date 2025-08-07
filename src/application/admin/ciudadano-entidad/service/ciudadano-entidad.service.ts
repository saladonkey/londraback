import { BaseService } from '../../../../common/base'
import { CiudadanoEntidadRepository } from '../repository/ciudadano-entidad.repository'
import { EntityManager } from 'typeorm'
import { Inject } from '@nestjs/common'

export class CiudadanoEntidadService extends BaseService {
  constructor(
    @Inject(CiudadanoEntidadRepository)
    private readonly ciudadanoEntidadRepository: CiudadanoEntidadRepository
  ) {
    super()
  }

  async buscarPorNroDocumento(
    nroDocumento: string,
    transaction?: EntityManager
  ) {
    return await this.ciudadanoEntidadRepository.buscarUsuarioEntidad(
      { nroDocumento },
      transaction
    )
  }

  async buscarPorIdEntidadGobBo(
    paramsBusqueda: {
      nroDocumento: string
      idEntidadGobBo?: string
    },
    transaction?: EntityManager
  ) {
    return await this.ciudadanoEntidadRepository.buscarUsuarioEntidad(
      paramsBusqueda,
      transaction
    )
  }

  async crear(
    datos: { idEntidad: string; nroDocumento: string },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    return await this.ciudadanoEntidadRepository.crear(
      datos,
      usuarioAuditoria,
      transaction
    )
  }
}
