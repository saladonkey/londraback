import { Injectable } from '@nestjs/common'
import { Brackets, DataSource, EntityManager } from 'typeorm'
import { BaseRepository } from '../../../../common/base'
import { FiltrosGestorDto } from '../../regionales/dto/filtro-regional.dto'
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity'
import { ActualizarGestorCorrespondenciaDto } from '../dto/actualizar-gestor-correspondencia.dto'
import { GestorCorrespondenciaEstado } from '../constant'
import { GestorCorrespondencia } from '../entity'

@Injectable()
export class GestorCorrespondenciaRepository extends BaseRepository<GestorCorrespondencia> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, GestorCorrespondencia)
  }

  runTransaction<E>(op: (entityManager: EntityManager) => Promise<E>) {
    return this.dataSource.transaction<E>(op)
  }

  async contarGestoresActivas(
    gestorSalida: boolean = false,
    transaction?: EntityManager
  ): Promise<number> {
    const repo = transaction
      ? transaction.getRepository(GestorCorrespondencia)
      : this.dataSource.getRepository(GestorCorrespondencia)

    return await repo.count({
      where: {
        estado: GestorCorrespondenciaEstado.ACTIVO,
        gestorSalida,
      },
    })
  }

  async buscarPorId(id: string, transaction?: EntityManager) {
    return await this.dbBuscarRegistro({ where: { id: id } }, transaction)
  }

  async listar(paginacionQueryDto: FiltrosGestorDto) {
    const {
      limite,
      saltar,
      filtro,
      orden,
      sentido,
      estado,
      idRegional,
      gestorSalida,
    } = paginacionQueryDto
    const query = this.dataSource
      .getRepository(GestorCorrespondencia)
      .createQueryBuilder('gestor')
      .select([
        'gestor.id',
        'gestor.nombre',
        'gestor.estado',
        'gestor.idRegional',
      ])
      .take(limite)
      .skip(saltar)

    switch (orden) {
      case 'nombre':
        query.addOrderBy('gestor.nombre', sentido)
        break
      case 'estado':
        query.addOrderBy('gestor.estado', sentido)
        break
      default:
        query.orderBy('gestor.id', 'DESC')
    }

    if (filtro) {
      this.whereUnaccent(query, 'gestor.nombre', filtro, 'filtro')
    }
    if (estado) {
      query.andWhere(
        new Brackets((qb) => {
          qb.orWhere('gestor.estado = :estado', {
            estado: estado,
          })
        })
      )
    }

    if (idRegional) {
      query.andWhere(
        new Brackets((qb) => {
          qb.orWhere('gestor.idRegional = :regional', {
            regional: idRegional,
          })
        })
      )
    }

    if (gestorSalida) {
      query.andWhere('gestor.gestorSalida = :gestorSalida', { gestorSalida })
    }

    return await query.getManyAndCount()
  }

  async listarTodosGestores(transaction?: EntityManager) {
    const query = (transaction || this.dataSource)
      .getRepository(GestorCorrespondencia)
      .createQueryBuilder('gestor')
      .select([
        'gestor.id',
        'gestor.nombre',
        'gestor.estado',
        'gestor.idRegional',
      ])
    return await query.getMany()
  }

  async buscarPorIdRegional(idRegional: string, transaction?: EntityManager) {
    const repo = transaction
      ? transaction.getRepository(GestorCorrespondencia)
      : this.dataSource.getRepository(GestorCorrespondencia)

    return await repo.findOne({
      where: { idRegional, estado: GestorCorrespondenciaEstado.ACTIVO },
    })
  }

  async buscarGestoresPorIdRegional(
    idRegional: string,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(GestorCorrespondencia)
      : this.dataSource.getRepository(GestorCorrespondencia)

    return await repo.find({
      where: { idRegional, estado: GestorCorrespondenciaEstado.ACTIVO },
    })
  }

  async crear(
    datos: {
      nombre: string
      idRegional: string
      gestorSalida?: boolean
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<GestorCorrespondencia> =
      new GestorCorrespondencia({
        nombre: datos.nombre,
        idRegional: datos.idRegional,
        usuarioCreacion: usuarioAuditoria,
        estado: GestorCorrespondenciaEstado.ACTIVO,
        gestorSalida: datos.gestorSalida,
      })
    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async actualizar(
    idRegional: string,
    datos: ActualizarGestorCorrespondenciaDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = {
      ...datos,
      usuarioCreacion: usuarioAuditoria,
    }
    await this.dbActualizarRegistro(
      { idRegional: idRegional },
      datosGuardar,
      transaction
    )
  }

  async actualizarGestorPorId(
    idGestor: string,
    datos: ActualizarGestorCorrespondenciaDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = {
      ...datos,
      usuarioCreacion: usuarioAuditoria,
    }
    await this.dbActualizarRegistro({ id: idGestor }, datosGuardar, transaction)
  }

  async actualizarEstado(
    idGestor: string,
    estado: GestorCorrespondenciaEstado,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<GestorCorrespondencia> =
      new GestorCorrespondencia({
        estado: estado,
        usuarioModificacion: usuarioAuditoria,
      })
    return await this.dbActualizarRegistro(
      { id: idGestor },
      datosGuardar,
      transaction
    )
  }
}
