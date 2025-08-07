import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { UsuarioGestorCorrespondencia } from '../entity'
import { BaseRepository } from '../../../../common/base'
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity'
import { CrearUsuarioGestorCorrespondenciaDto } from '../dto'
import { UsuarioGestorCorrespondenciaEstado } from '../constant'

@Injectable()
export class UsuarioGestorCorrespondenciaRepository extends BaseRepository<UsuarioGestorCorrespondencia> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, UsuarioGestorCorrespondencia)
  }

  runTransaction<E>(op: (entityManager: EntityManager) => Promise<E>) {
    return this.dataSource.transaction<E>(op)
  }

  async crear(
    datos: CrearUsuarioGestorCorrespondenciaDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<UsuarioGestorCorrespondencia> =
      new UsuarioGestorCorrespondencia({
        idUsuario: datos.idUsuario,
        idGestorCorrespondencia: datos.idGestorCorrespondencia,
        usuarioCreacion: usuarioAuditoria,
      })

    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async buscarAsignacionUsuarioGestorCorrespondencia(
    idUsuario: string,
    idGestorCorrespondencia: string,
    transaction?: EntityManager
  ) {
    const query = this.dbObtenerRepo(transaction)
      .createQueryBuilder('usuarioGestor')
      .select([
        'usuarioGestor',
        'usuarioGestor.idUsuario',
        'usuarioGestor.idGestorCorrespondencia',
        'usuarioGestor.estado',
      ])
      .where('usuarioGestor.idUsuario = :idUsuario', {
        idUsuario,
      })
      .andWhere(
        'usuarioGestor.idGestorCorrespondencia = :idGestorCorrespondencia',
        { idGestorCorrespondencia }
      )

    return await query.getOne()
  }

  async activarUsuarioGestorCorrespondencia(
    idUsuarioGestorCorrespondencia: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    await (transaction || this.dataSource)
      .getRepository(UsuarioGestorCorrespondencia)
      .update(
        { id: idUsuarioGestorCorrespondencia },
        {
          estado: UsuarioGestorCorrespondenciaEstado.ACTIVO,
          usuarioModificacion: usuarioAuditoria,
        }
      )
  }

  async inactivarUsuarioGestorCorrespondencia(
    idUsuarioGestorCorrespondencia: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    await (transaction || this.dataSource)
      .getRepository(UsuarioGestorCorrespondencia)
      .update(
        { id: idUsuarioGestorCorrespondencia },
        {
          estado: UsuarioGestorCorrespondenciaEstado.INACTIVO,
          usuarioModificacion: usuarioAuditoria,
        }
      )
  }

  async buscarPorIdUsuario(idUsuario: string, transaction?: EntityManager) {
    return await this.dbObtenerRepo(transaction)
      .createQueryBuilder('usuarioGestor')
      .innerJoinAndSelect(
        'usuarioGestor.gestorCorrespondencia',
        'gestorCorrespondencia'
      )
      .select([
        'usuarioGestor.idUsuario',
        'usuarioGestor.idGestorCorrespondencia',
        'usuarioGestor.estado',
        'gestorCorrespondencia.id',
        'gestorCorrespondencia.gestorSalida',
      ])
      .where('usuarioGestor.idUsuario = :idUsuario', { idUsuario })
      .getMany()
  }

  async actualizarEstadoUsuarioGestorCorrespondencia(
    id: string,
    estado: UsuarioGestorCorrespondenciaEstado,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosActualizar = new UsuarioGestorCorrespondencia({
      estado: estado,
      usuarioModificacion: usuarioAuditoria,
    })

    return await this.dbObtenerRepo(transaction).update(id, datosActualizar)
  }

  async buscarUsuariosPorGestorCorrespondencia(
    idGestorCorrespondencia: string,
    distintoGestorCorrespondencia?: boolean,
    transaction?: EntityManager
  ) {
    const query = this.dbObtenerRepo(transaction)
      .createQueryBuilder('usuarioGestorCorrespondencia')
      .innerJoinAndSelect('usuarioGestorCorrespondencia.usuario', 'usuario')
      .innerJoinAndSelect('usuario.persona', 'persona')
      .select([
        'usuarioGestorCorrespondencia',
        'usuarioGestorCorrespondencia.idUsuario',
        'usuarioGestorCorrespondencia.idGestorCorrespondencia',
        'usuario.id',
        'persona.nombres',
        'persona.primerApellido',
        'persona.segundoApellido',
      ])

    if (distintoGestorCorrespondencia) {
      query.where(
        'usuarioGestorCorrespondencia.idGestorCorrespondencia != :idGestorCorrespondencia',
        { idGestorCorrespondencia }
      )
    } else {
      query.where(
        'usuarioGestorCorrespondencia.idGestorCorrespondencia = :idGestorCorrespondencia',
        { idGestorCorrespondencia }
      )
    }

    return await query.getMany()
  }
}
