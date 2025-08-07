import { Injectable } from '@nestjs/common'
import { PaginacionQueryDto } from '../../../../common/dto/paginacion-query.dto'
import { DataSource } from 'typeorm'
import { ParametroValidacion } from '../../entity'
import { BaseRepository } from '../../../../common/base'

@Injectable()
export class ConsultaParametroValidacionRepository extends BaseRepository<ParametroValidacion> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, ParametroValidacion)
  }

  async listar(paginacionQueryDto: PaginacionQueryDto) {
    const { limite, saltar } = paginacionQueryDto
    const query = this.dataSource
      .getRepository(ParametroValidacion)
      .createQueryBuilder('parametroValidacion')
      .select([
        'parametroValidacion.id',
        'parametroValidacion.grupo',
        'parametroValidacion.campo',
        'parametroValidacion.tipoValidacion',
        'parametroValidacion.valor',
        'parametroValidacion.estado',
      ])
      .take(limite)
      .skip(saltar)

    return await query.getManyAndCount()
  }

  async buscarPorId(id: string) {
    return await this.dataSource
      .getRepository(ParametroValidacion)
      .createQueryBuilder('parametroValidacion')
      .where({ id: id })
      .getOne()
  }
}
