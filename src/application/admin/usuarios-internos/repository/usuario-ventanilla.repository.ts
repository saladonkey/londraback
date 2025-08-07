import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { UsuarioVentanilla } from '../entity'
import { BaseRepository } from '../../../../common/base'
import { CrearUsuarioVentanillaDto } from '../dto'
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity'
import { UsuarioVentanillaEstado } from '../constant'

@Injectable()
export class UsuarioVentanillaRepository extends BaseRepository<UsuarioVentanilla> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, UsuarioVentanilla)
  }

  runTransaction<E>(op: (entityManager: EntityManager) => Promise<E>) {
    return this.dataSource.transaction<E>(op)
  }

  async crear(
    datos: CrearUsuarioVentanillaDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<UsuarioVentanilla> =
      new UsuarioVentanilla({
        idUsuario: datos.idUsuario,
        idVentanilla: datos.idVentanilla,
        usuarioCreacion: usuarioAuditoria,
      })

    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async buscarAsignacionUsuarioVentanilla(
    idUsuario: string,
    idVentanilla: string,
    transaction?: EntityManager
  ) {
    const query = this.dbObtenerRepo(transaction)
      .createQueryBuilder('usuarioVentanilla')
      .select([
        'usuarioVentanilla',
        'usuarioVentanilla.idUsuario',
        'usuarioVentanilla.idVentanilla',
        'usuarioVentanilla.estado',
      ])
      .where('usuarioVentanilla.idUsuario = :idUsuario', { idUsuario })
      .andWhere('usuarioVentanilla.idVentanilla = :idVentanilla', {
        idVentanilla,
      })

    return await query.getOne()
  }

  async activarUsuarioVentanilla(
    idUsuarioVentanilla: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    await (transaction || this.dataSource)
      .getRepository(UsuarioVentanilla)
      .update(
        { id: idUsuarioVentanilla },
        {
          estado: UsuarioVentanillaEstado.ACTIVO,
          usuarioModificacion: usuarioAuditoria,
        }
      )
  }

  async inactivarUsuarioVentanilla(
    idUsuarioVentanilla: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    await (transaction || this.dataSource)
      .getRepository(UsuarioVentanilla)
      .update(
        { id: idUsuarioVentanilla },
        {
          estado: UsuarioVentanillaEstado.INACTIVO,
          usuarioModificacion: usuarioAuditoria,
        }
      )
  }

  async buscarPorIdUsuario(idUsuario: string, transaction?: EntityManager) {
    return await this.dbObtenerRepo(transaction)
      .createQueryBuilder('usuarioVentanilla')
      .select([
        'usuarioVentanilla.idUsuario',
        'usuarioVentanilla.idVentanilla',
        'usuarioVentanilla.estado',
      ])
      .where('usuarioVentanilla.idUsuario = :idUsuario', { idUsuario })
      .getMany()
  }
}
