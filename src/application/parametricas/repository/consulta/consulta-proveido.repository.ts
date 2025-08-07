import { Injectable } from '@nestjs/common'
import { Brackets, DataSource, ILike } from 'typeorm'
import { Proveido } from '../../entity'
import { BaseRepository } from '../../../../common/base'
import { CrearProveidoDto } from '../../dto/crear-proveido.dto'
import { ActualizarProveidoDto } from '../../dto/actualizar-proveido.dto'
import { FiltroProveidosDto } from '../../dto/filtro-proveido.dto'
import { ProveidoEstado } from '../../constant'

@Injectable()
export class ConsultaProveidoRepository extends BaseRepository<Proveido> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, Proveido)
  }

  async listar(paginacionQueryDto: FiltroProveidosDto) {
    const { limite, saltar, orden, sentido, estado, proveido } =
      paginacionQueryDto
    const query = this.dataSource
      .getRepository(Proveido)
      .createQueryBuilder('proveido')
      .select([
        'proveido.id', //
        'proveido.proveido',
        'proveido.estado',
      ])
      .take(limite)
      .skip(saltar)
    switch (orden) {
      case 'proveido':
        query.addOrderBy('proveido.proveido', sentido)
        break
      case 'estado':
        query.addOrderBy('proveido.estado', sentido)
        break

      default:
        query.orderBy('proveido.id', 'DESC')
    }
    if (proveido) {
      this.whereUnaccent(query, 'proveido.proveido', proveido, 'filtro')
    }
    if (estado) {
      query.andWhere(
        new Brackets((qd) => {
          qd.orWhere('proveido.estado = :estado', { estado: estado })
        })
      )
    }
    return await query.getManyAndCount()
  }

  async listarTodos() {
    const query = this.dataSource
      .getRepository(Proveido)
      .createQueryBuilder('proveido')
      .select(['proveido.id', 'proveido.proveido', 'proveido.estado'])
      .andWhere('proveido.estado = :estado', { estado: ProveidoEstado.ACTIVO })
    return await query.getMany()
  }

  async buscarProveido(nombreProveido: CrearProveidoDto) {
    const { proveido } = nombreProveido
    const result = await this.dataSource
      .getRepository(Proveido)
      .findOne({ where: { proveido: ILike(proveido) } })
    return result
  }

  async agregarProveido(
    crearProveido: CrearProveidoDto,
    usuarioAuditoria: string
  ) {
    const newProveido = new Proveido({
      ...crearProveido,
      usuarioCreacion: usuarioAuditoria,
    })
    const result = await this.dataSource
      .getRepository(Proveido)
      .save(newProveido)

    return result
  }

  async actulizarProveido(
    idProveido: string,
    dataProveido: ActualizarProveidoDto,
    usuarioAuditoria: string
  ) {
    const actualizarProveido = new Proveido({
      ...dataProveido,
      usuarioModificacion: usuarioAuditoria,
    })

    const result = await this.dataSource
      .getRepository(Proveido)
      .update(idProveido, actualizarProveido)

    return result
  }

  async eliminarProveido(idProveido: string) {
    const result = await this.dataSource
      .createQueryBuilder()
      .delete()
      .from(Proveido)
      .where('id=:id', { id: idProveido })
      .execute()

    return result
  }
}
