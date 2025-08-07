import { Injectable } from '@nestjs/common'
import { BaseRepository } from '../../../../common/base'
import { ComisionUsuario, TrayectoriaComisionUsuario } from '../entity'
import { DataSource, EntityManager } from 'typeorm'
import { PaginacionQueryDto } from '../../../../common/dto/paginacion-query.dto'
import { ComisionUsuarioEstado } from '../constant'
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity'
import dayjs from 'dayjs'

@Injectable()
export class TrayectoriaComisionUsuarioRepository extends BaseRepository<TrayectoriaComisionUsuario> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, TrayectoriaComisionUsuario)
  }

  async listarHistoricoComisionUsuario(
    idUsuario: string,
    paginacionQueryDto: PaginacionQueryDto
  ) {
    const { limite, saltar, orden, sentido } = paginacionQueryDto
    const query = this.dataSource
      .getRepository(TrayectoriaComisionUsuario)
      .createQueryBuilder('historicoComisionUsuario')
      .leftJoinAndSelect('historicoComisionUsuario.organismo', 'organismo')
      .select([
        'historicoComisionUsuario.id',
        'historicoComisionUsuario.idUsuario',
        'historicoComisionUsuario.idOrganismo',
        'historicoComisionUsuario.fechaInicio',
        'historicoComisionUsuario.fechaFin',
        'historicoComisionUsuario.estado',
        'organismo.id',
        'organismo.nombre',
      ])
      .where('historicoComisionUsuario.idUsuario = :idUsuario', {
        idUsuario: idUsuario,
      })
      .andWhere('historicoComisionUsuario.estado = :estado', {
        estado: ComisionUsuarioEstado.FINALIZADO,
      })
      .take(limite)
      .skip(saltar)

    switch (orden) {
      case 'organismo':
        query.addOrderBy('organismo.nombre', sentido)
        break
      case 'fecha_inicio':
        query.addOrderBy('historicoComisionUsuario.fechaInicio', sentido)
        break
      case 'fecha_fin':
        query.addOrderBy('historicoComisionUsuario.fechaFin', sentido)
        break
      default:
        query.addOrderBy('historicoComisionUsuario.id', 'ASC')
    }

    return await query.getManyAndCount()
  }

  async crearHistorico(
    datos: ComisionUsuario,
    usuarioAuditoria: string,
    fechaFinUpdate?: Date,
    transaction?: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<TrayectoriaComisionUsuario> =
      new TrayectoriaComisionUsuario({
        estado: 'FINALIZADO',
        idUsuario: datos.idUsuario,
        idOrganismo: datos.idOrganismo,
        fechaInicio: datos.fechaInicio,
        fechaFin: fechaFinUpdate
          ? fechaFinUpdate
          : datos.fechaFin
            ? datos.fechaFin
            : dayjs().toDate(),
        fechaAsignacion: dayjs().toDate(),
        usuarioCreacion: usuarioAuditoria,
      })
    return await this.dbCrearRegistro(datosGuardar, transaction)
  }
}
