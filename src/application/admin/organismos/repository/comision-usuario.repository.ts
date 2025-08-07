import { Injectable } from '@nestjs/common'
import { BaseRepository } from '../../../../common/base'
import { ComisionUsuario } from '../entity'
import { DataSource, EntityManager } from 'typeorm'
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity'
import dayjs from 'dayjs'
import { ComisionUsuarioEstado } from '../constant'

@Injectable()
export class ComisionUsuarioRepository extends BaseRepository<ComisionUsuario> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, ComisionUsuario)
  }

  async crear(
    datos: {
      idUsuario: string
      idOrganismo: string
      fechaInicio: string
      fechaFin: string | null
      estado: ComisionUsuarioEstado
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<ComisionUsuario> =
      new ComisionUsuario({
        idUsuario: datos.idUsuario,
        idOrganismo: datos.idOrganismo,
        fechaInicio: dayjs(datos.fechaInicio, 'YYYY-MM-DD').toDate(),
        fechaFin: datos.fechaFin
          ? dayjs(datos.fechaFin, 'YYYY-MM-DD').toDate()
          : null,
        estado: datos.estado,
        fechaAsignacion: dayjs().toDate(),
        usuarioCreacion: usuarioAuditoria,
      })
    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async actualizarAsignacion(
    idUsuarioComision: string,
    datos: {
      fechaInicio: string
      fechaFin: string | null
      fechaFinalizacion?: string | null
      estado?: ComisionUsuarioEstado
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    return await this.dbActualizarRegistro(
      { id: idUsuarioComision },
      {
        fechaInicio: dayjs(datos.fechaInicio, 'YYYY-MM-DD').toDate(),
        fechaFin: datos.fechaFin
          ? dayjs(datos.fechaFin, 'YYYY-MM-DD').toDate()
          : null,
        fechaFinalizacion:
          typeof datos.fechaFinalizacion !== 'undefined'
            ? datos.fechaFinalizacion
              ? dayjs(datos.fechaFinalizacion, 'YYYY-MM-DD').toDate()
              : null
            : undefined,
        fechaAsignacion: dayjs().toDate(),
        usuarioModificacion: usuarioAuditoria,
        estado: datos.estado,
      },
      transaction
    )
  }

  async activarAsignacion(
    idUsuarioComision: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    await this.dbActualizarRegistro(
      { id: idUsuarioComision },
      {
        estado: ComisionUsuarioEstado.ACTIVO,
        fechaAsignacion: dayjs().toDate(),
        fechaFinalizacion: null,
        usuarioModificacion: usuarioAuditoria,
      },
      transaction
    )
  }

  async finalizarAsignacion(
    idUsuarioComision: string,
    usuarioAuditoria: string,
    fechaFinUpdate?: Date,
    transaction?: EntityManager
  ) {
    return await this.dbActualizarRegistro(
      { id: idUsuarioComision },
      {
        estado: ComisionUsuarioEstado.FINALIZADO,
        fechaFinalizacion: dayjs().toDate(),
        usuarioModificacion: usuarioAuditoria,
        fechaFin: fechaFinUpdate,
      },
      transaction
    )
  }

  async eliminarAsignacion(
    idUsuarioComision: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    return await this.dbActualizarRegistro(
      { id: idUsuarioComision },
      {
        estado: ComisionUsuarioEstado.ELIMINADO,
        // TODO - Agregar fecha de eliminación
        // fechaEliminacion: dayjs().toDate(),
        usuarioModificacion: usuarioAuditoria,
      },
      transaction
    )
  }

  async buscarAsignacion(
    idUsuario: string,
    idOrganismo: string,
    transaction?: EntityManager
  ) {
    return await this.dbBuscarRegistro(
      {
        where: {
          idUsuario,
          idOrganismo,
        },
      },
      transaction
    )
  }

  async existeAsignacion(
    idUsuario: string,
    estado: ComisionUsuarioEstado,
    transaction?: EntityManager
  ) {
    return await this.dbObtenerRepo(transaction)
      .createQueryBuilder('ComisionUsuario')
      .select([
        'ComisionUsuario.id',
        'ComisionUsuario.estado',
        'ComisionUsuario.idUsuario',
        'ComisionUsuario.idOrganismo',
        'ComisionUsuario.fechaInicio',
        'ComisionUsuario.fechaFin',
        'ComisionUsuario.fechaFinalizacion',
      ])
      .where('ComisionUsuario.idUsuario = :idUsuario', { idUsuario })
      .andWhere('ComisionUsuario.estado = :estado', { estado })
      .getOne()
  }

  async buscarComisionesParaFinalizar() {
    return await this.dbObtenerRepo()
      .createQueryBuilder('comisionUsuario')
      .select([
        'comisionUsuario.id',
        'comisionUsuario.idUsuario',
        'comisionUsuario.idOrganismo',
        'comisionUsuario.estado',
        'comisionUsuario.fechaInicio',
        'comisionUsuario.fechaFin',
        'comisionUsuario.fechaFinalizacion',
        'comisionUsuario.fechaAsignacion',
      ])
      .where('comisionUsuario.fechaFin is not null')
      .andWhere('comisionUsuario.estado IN (:...estadoUC)', {
        estadoUC: [
          ComisionUsuarioEstado.ACTIVO,
          ComisionUsuarioEstado.PENDIENTE,
        ],
      })
      .andWhere('"comisionUsuario"."fecha_fin" < now()')
      .getMany()
  }

  async buscarComisionesPendientesActivacion() {
    return await this.dbObtenerRepo()
      .createQueryBuilder('comisionUsuario')
      .select([
        'comisionUsuario.id',
        'comisionUsuario.idUsuario',
        'comisionUsuario.idOrganismo',
        'comisionUsuario.estado',
        'comisionUsuario.fechaInicio',
        'comisionUsuario.fechaFin',
        'comisionUsuario.fechaFinalizacion',
        'comisionUsuario.fechaAsignacion',
      ])
      .where('comisionUsuario.estado = :estado', {
        estado: ComisionUsuarioEstado.PENDIENTE,
      })
      .andWhere('"comisionUsuario"."fecha_inicio" < now()')
      .getMany()
  }

  async buscarPorUsuario(
    idUsuario: string,
    estados: ComisionUsuarioEstado[],
    transaction?: EntityManager
  ) {
    const query = this.dbObtenerRepo(transaction)
      .createQueryBuilder('comisionUsuario')
      .innerJoinAndSelect('comisionUsuario.organismo', 'organismo')
      .select([
        'comisionUsuario.id',
        'comisionUsuario.estado',
        'comisionUsuario.fechaInicio',
        'comisionUsuario.fechaFin',
        'comisionUsuario.idUsuario',
        'comisionUsuario.idOrganismo',
        'organismo.id',
        'organismo.nombre',
      ])

    if (idUsuario) {
      query.andWhere('comisionUsuario.idUsuario = :idUsuario', { idUsuario })
    }

    if (estados.length > 0) {
      query.andWhere('comisionUsuario.estado IN (:...estados)', { estados })
    }

    return await query.getOne()
  }
}
