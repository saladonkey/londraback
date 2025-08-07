import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { Entidad } from '../../../application/admin/entidades/entity'
import { BaseRepository } from '../../../common/base'
import { ENTIDAD_CERO } from '../../../common/constants'

@Injectable()
export class EntidadInfoRepository extends BaseRepository<Entidad> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, Entidad)
  }

  async buscarEntidad(transaction?: EntityManager) {
    return await (transaction || this.dataSource)
      .getRepository(Entidad)
      .createQueryBuilder('entidad')
      .cache(true, 10000)
      .select([
        'entidad.id',
        'entidad.nombre',
        'entidad.sigla',
        'entidad.tipoInstancia',
        'entidad.completado',
      ])
      .where('entidad.id = :id', { id: ENTIDAD_CERO })
      .getOne()
  }
}
