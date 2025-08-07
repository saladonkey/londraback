import { Injectable } from '@nestjs/common'
import { Brackets, DataSource, EntityManager } from 'typeorm'
import { BaseRepository } from '../../../../common/base'
import { PaginacionQueryDto } from '../../../../common/dto/paginacion-query.dto'
import { EstadoComponente } from '../constant'
import { Componente } from '../entity'
import { EtiquetaComponente } from '../../../componentes'

@Injectable()
export class ComponenteRepository extends BaseRepository<Componente> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, Componente)
  }

  async listarComponentes(paginacionQueryDto: PaginacionQueryDto) {
    const { filtro } = paginacionQueryDto

    const query = this.dataSource
      .getRepository(Componente)
      .createQueryBuilder('componente')
      .select([
        'componente.id',
        'componente.etiqueta',
        'componente.nombre',
        'componente.icono',
        'componente.unico',
        'componente.descripcion',
        'componente.valorInicial',
        'componente.valorEjemplo',
        'componente.configInicial',
      ])
      .where('componente.estado = :estado', {
        estado: EstadoComponente.ACTIVO,
      })
      .orderBy('componente.nombre', 'ASC')

    if (filtro) {
      query.andWhere(
        new Brackets((qb) => {
          qb.where('componente.nombre ilike :nombre', { nombre: `%${filtro}%` })
          qb.orWhere('componente.descripcion ilike :descripcion', {
            descripcion: `%${filtro}%`,
          })
        })
      )
    }

    return await query.getMany()
  }

  async buscarComponentePorEtiqueta(
    etiqueta: EtiquetaComponente,
    transaction?: EntityManager
  ) {
    return await this.dbBuscarRegistro({ where: { etiqueta } }, transaction)
  }
}
