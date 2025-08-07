import { Injectable } from '@nestjs/common'
import { BaseRepository } from '../../../../common/base'
import { CiudadanoEntidad } from '../entity'
import { DataSource, EntityManager } from 'typeorm'
import { CiudadanoEntidadEstado } from '../constants'

@Injectable()
export class CiudadanoEntidadRepository extends BaseRepository<CiudadanoEntidad> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, CiudadanoEntidad)
  }

  async buscarUsuarioEntidad(
    paramsBusqueda: {
      nroDocumento: string
      idEntidadGobBo?: string
    },
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(CiudadanoEntidad)
      : this.dataSource.getRepository(CiudadanoEntidad)

    const query = repo
      .createQueryBuilder('ciudadanoEntidad')
      .innerJoinAndSelect('ciudadanoEntidad.entidad', 'entidad')
      .where('ciudadanoEntidad.nroDocumento = :nroDocumento', {
        nroDocumento: paramsBusqueda.nroDocumento,
      })
      .andWhere('ciudadanoEntidad.estado = :estado', {
        estado: CiudadanoEntidadEstado.ACTIVO,
      })

    if (paramsBusqueda.idEntidadGobBo) {
      query.andWhere('entidad.idEntidadGobBo = :idEntidadGobBo', {
        idEntidadGobBo: paramsBusqueda.idEntidadGobBo,
      })
    }

    return await query.getOne()
  }

  async crear(
    datos: { idEntidad: string; nroDocumento: string },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new CiudadanoEntidad({
      ...datos,
      usuarioCreacion: usuarioAuditoria,
    })
    return await this.dbCrearRegistro(datosGuardar, transaction)
  }
}
