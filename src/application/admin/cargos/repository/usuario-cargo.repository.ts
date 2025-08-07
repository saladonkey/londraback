import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { UsuarioCargo } from '../entity'
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity'
import { BaseRepository } from '../../../../common/base'
import { UsuarioCargoEstado } from '../constant'
import { ParamTipoAsignacionCargo } from '../../../../common/constants/parametro.enum'
import dayjs from 'dayjs'
import { UsuarioEstado } from '../../../../core/usuario/entity/usuario.entity'
import { EstadoDocumento } from '../../../correspondencia/documentos/constant'
import { Documento } from '../../../correspondencia/documentos/entity'

@Injectable()
export class UsuarioCargoRepository extends BaseRepository<UsuarioCargo> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, UsuarioCargo)
  }

  async crearAsignacion(
    datos: {
      idUsuario: string
      idCargo: string
      tipoAsignacion: ParamTipoAsignacionCargo
      fechaInicio: string
      fechaFin: string | null
      idDocInterino?: string | null
      estado: UsuarioCargoEstado
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<UsuarioCargo> = new UsuarioCargo(
      {
        idUsuario: datos.idUsuario,
        idCargo: datos.idCargo,
        tipoAsignacion: datos.tipoAsignacion,
        idDocInterino: datos.idDocInterino,
        fechaInicio: dayjs(datos.fechaInicio, 'YYYY-MM-DD').toDate(),
        fechaFin: datos.fechaFin
          ? dayjs(datos.fechaFin).endOf('day').toDate()
          : null,
        fechaAsignacion: dayjs().toDate(),
        estado: datos.estado,
        usuarioCreacion: usuarioAuditoria,
      }
    )
    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async actualizarAsignacion(
    idUsuarioCargo: string,
    datos: {
      fechaInicio?: string // YYYY-MM-DD
      fechaFin?: string | null // YYYY-MM-DD
      tipoAsignacion?: ParamTipoAsignacionCargo
      idDocInterino?: string | null
      estado?: UsuarioCargoEstado
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosActualizar = new UsuarioCargo({
      fechaInicio: datos.fechaInicio
        ? dayjs(datos.fechaInicio, 'YYYY-MM-DD').toDate()
        : undefined,
      fechaFin:
        typeof datos.fechaFin !== 'undefined'
          ? datos.fechaFin
            ? dayjs(datos.fechaFin).endOf('day').toDate()
            : null
          : undefined,
      tipoAsignacion: datos.tipoAsignacion,
      fechaAsignacion: dayjs().toDate(),
      usuarioModificacion: usuarioAuditoria,
      idDocInterino: datos.idDocInterino,
      estado: datos.estado,
    })

    return await this.dbActualizarRegistro(
      { id: idUsuarioCargo },
      datosActualizar,
      transaction
    )
  }

  async activarAsignacion(
    idUsuarioCargo: string,
    estado: UsuarioCargoEstado.ACTIVO | UsuarioCargoEstado.PENDIENTE,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    await this.dbActualizarRegistro(
      { id: idUsuarioCargo },
      {
        estado: estado,
        fechaAsignacion: dayjs().toDate(),
        fechaFinalizacion: null,
        usuarioModificacion: usuarioAuditoria,
      },
      transaction
    )
  }

  async finalizarAsignacion(
    idUsuarioCargo: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    return await this.dbActualizarRegistro(
      { id: idUsuarioCargo },
      {
        estado: UsuarioCargoEstado.FINALIZADO,
        fechaFinalizacion: dayjs().toDate(),
        usuarioModificacion: usuarioAuditoria,
      },
      transaction
    )
  }

  async eliminarAsignacion(
    idUsuarioCargo: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    return await this.dbActualizarRegistro(
      { id: idUsuarioCargo },
      {
        estado: UsuarioCargoEstado.ELIMINADO,
        // TODO - Agregar fecha de eliminación
        // fechaEliminacion: dayjs().toDate(),
        usuarioModificacion: usuarioAuditoria,
      },
      transaction
    )
  }

  async buscarAsignacion(
    idUsuario: string,
    idCargo: string,
    transaction?: EntityManager
  ) {
    const query = (transaction || this.dataSource)
      .getRepository(UsuarioCargo)
      .createQueryBuilder('usuarioCargo')
      .leftJoinAndSelect('usuarioCargo.cargo', 'cargo')
      .leftJoinAndSelect('usuarioCargo.usuario', 'usuario')
      .leftJoinAndSelect('usuario.persona', 'persona')
      .select([
        'usuarioCargo.id',
        'usuarioCargo.fechaInicio',
        'usuarioCargo.fechaFin',
        'usuarioCargo.fechaFinalizacion',
        'usuarioCargo.fechaAsignacion',
        'usuarioCargo.tipoAsignacion',
        'usuarioCargo.cargo',
        'usuarioCargo.idCargo',
        'usuarioCargo.estado',
        'usuarioCargo.idUsuario',
        'cargo.id',
        'cargo.nombre',
        'cargo.tipo',
        'cargo.idOrganismo',
        'usuario.id',
        'persona.id',
        'persona.nombres',
        'persona.primerApellido',
        'persona.segundoApellido',
        'persona.nroDocumento',
      ])
      .where('usuarioCargo.idUsuario = :idUsuario', { idUsuario })
      .andWhere('usuarioCargo.idCargo = :idCargo', { idCargo })
      .getOne()
    return await query
  }

  async buscarTipoAsignacion(
    tipoAsignacion: ParamTipoAsignacionCargo,
    idUsuario: string | undefined,
    idCargo: string | undefined,
    estados: UsuarioCargoEstado[],
    transaction?: EntityManager
  ) {
    const query = (transaction || this.dataSource)
      .getRepository(UsuarioCargo)
      .createQueryBuilder('usuarioCargo')
      .innerJoinAndSelect('usuarioCargo.cargo', 'cargo')
      .select([
        'usuarioCargo.id',
        'usuarioCargo.estado',
        'usuarioCargo.fechaInicio',
        'usuarioCargo.cargo',
        'usuarioCargo.fechaFin',
        'usuarioCargo.tipoAsignacion',
        'usuarioCargo.idUsuario',
        'usuarioCargo.idCargo',
        'cargo.id',
        'cargo.nombre',
      ])
      .andWhere('usuarioCargo.tipoAsignacion = :tipoAsignacion', {
        tipoAsignacion,
      })

    if (idUsuario) {
      query.andWhere('usuarioCargo.idUsuario = :idUsuario', { idUsuario })
    }

    if (idCargo) {
      query.andWhere('usuarioCargo.idCargo = :idCargo', { idCargo })
    }

    if (estados.length > 0) {
      query.andWhere('usuarioCargo.estado IN (:...estados)', { estados })
    }

    return await query.getOne()
  }

  async buscarCargosParaFinalizar() {
    return await this.dataSource
      .getRepository(UsuarioCargo)
      .createQueryBuilder('usuarioCargo')
      .select([
        'usuarioCargo.id',
        'usuarioCargo.idUsuario',
        'usuarioCargo.idCargo',
        'usuarioCargo.estado',
        'usuarioCargo.fechaInicio',
        'usuarioCargo.fechaFin',
        'usuarioCargo.fechaFinalizacion',
        'usuarioCargo.fechaAsignacion',
        'usuarioCargo.tipoAsignacion',
      ])
      .where('usuarioCargo.fechaFin is not null')
      .andWhere('usuarioCargo.estado IN (:...estadoUC)', {
        estadoUC: [
          UsuarioCargoEstado.ACTIVO,
          UsuarioCargoEstado.AUSENTE,
          UsuarioCargoEstado.PENDIENTE,
        ],
      })
      .andWhere('"usuarioCargo"."fecha_fin" < now()')
      .getMany()
  }

  async buscarCargosPendientesActivacion() {
    return await this.dataSource
      .getRepository(UsuarioCargo)
      .createQueryBuilder('usuarioCargo')
      .select([
        'usuarioCargo.id',
        'usuarioCargo.idUsuario',
        'usuarioCargo.idCargo',
        'usuarioCargo.estado',
        'usuarioCargo.fechaInicio',
        'usuarioCargo.fechaFin',
        'usuarioCargo.fechaFinalizacion',
        'usuarioCargo.fechaAsignacion',
        'usuarioCargo.tipoAsignacion',
      ])
      .where('usuarioCargo.estado = :estado', {
        estado: UsuarioCargoEstado.PENDIENTE,
      })
      .andWhere('"usuarioCargo"."fecha_inicio" < now()')
      .getMany()
  }

  // Devuelve TODAS las asignaciones que tiene (estados: ACTIVO, AUSENTE) o tuvo (FINALIZADO) un determinado usuario
  async buscarTodasAsignacionesUsuario(
    idUsuario: string,
    transaction?: EntityManager
  ) {
    const query = (transaction || this.dataSource)
      .getRepository(UsuarioCargo)
      .createQueryBuilder('usuarioCargo')
      .innerJoinAndSelect('usuarioCargo.cargo', 'cargo')
      .select([
        'usuarioCargo.id',
        'usuarioCargo.idUsuario',
        'usuarioCargo.idCargo',
        'usuarioCargo.tipoAsignacion',
        'usuarioCargo.fechaFin',
        'usuarioCargo.estado',
        'cargo.id',
        'cargo.nombre',
        'cargo.estado',
      ])
      .where('usuarioCargo.idUsuario = :idUsuario', { idUsuario })
      .andWhere('usuarioCargo.estado IN (:...estadoUC)', {
        estadoUC: [
          UsuarioCargoEstado.ACTIVO,
          UsuarioCargoEstado.AUSENTE,
          UsuarioCargoEstado.FINALIZADO,
        ],
      })
      .getMany()
    return await query
  }

  async actualizarEstadoAsignacion(
    id: string,
    estado: UsuarioCargoEstado,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosActualizar = new UsuarioCargo({
      estado,
      usuarioModificacion: usuarioAuditoria,
    })

    const query = (transaction || this.dataSource)
      .getRepository(UsuarioCargo)
      .createQueryBuilder('usuarioCargo')
      .update(UsuarioCargo)
      .set(datosActualizar)
      .where('id = :id', { id })
      .execute()
    return await query
  }

  async buscarAsignacionPorCargo(
    idCargo: string,
    tipoAsignacion: ParamTipoAsignacionCargo,
    estado: UsuarioCargoEstado,
    transaction?: EntityManager
  ) {
    const query = (transaction || this.dataSource)
      .getRepository(UsuarioCargo)
      .createQueryBuilder('usuarioCargo')
      .select([
        'usuarioCargo.id',
        'usuarioCargo.idUsuario',
        'usuarioCargo.idCargo',
        'usuarioCargo.tipoAsignacion',
        'usuarioCargo.fechaFin',
        'usuarioCargo.estado',
      ])
      .where('usuarioCargo.idCargo = :idCargo', { idCargo })
      .andWhere('usuarioCargo.tipoAsignacion = :tipoAsignacion', {
        tipoAsignacion,
      })
      .andWhere('usuarioCargo.estado = :estado', {
        estado: estado,
      })
      .getOne()
    return await query
  }

  async obtenerUsuarioPorCargo(
    idCargo: string,
    tipoAsignacion: ParamTipoAsignacionCargo,
    estados: UsuarioCargoEstado[],
    transaction?: EntityManager
  ) {
    const query = (transaction || this.dataSource)
      .getRepository(UsuarioCargo)
      .createQueryBuilder('usuarioCargo')
      .innerJoin('usuarioCargo.cargo', 'cargo')
      .innerJoin(
        'usuarioCargo.usuario',
        'usuario',
        'usuario.estado = :estado',
        {
          estado: UsuarioEstado.ACTIVE,
        }
      )
      .innerJoin('usuario.persona', 'persona')
      .select([
        'usuarioCargo.id',
        'usuarioCargo.idUsuario',
        'usuarioCargo.idCargo',
        'usuarioCargo.tipoAsignacion',
        'usuarioCargo.fechaFin',
        'usuarioCargo.estado',
        'cargo.id',
        'cargo.nombre',
        'usuario.id',
        'usuario.estado',
        'persona.id',
        'persona.nombres',
        'persona.primerApellido',
        'persona.segundoApellido',
        'persona.nroDocumento',
      ])
      .where('usuarioCargo.idCargo = :idCargo', { idCargo })
      .andWhere('usuarioCargo.tipoAsignacion = :tipoAsignacion', {
        tipoAsignacion,
      })
      .andWhere('usuarioCargo.estado IN (:...estados)', { estados })
      .getOne()
    return await query
  }

  async buscarDatosPersona(
    idUsuario: string,
    idCargo: string,
    transaction?: EntityManager
  ) {
    const query = (transaction || this.dataSource)
      .getRepository(UsuarioCargo)
      .createQueryBuilder('usuarioCargo')
      .innerJoinAndSelect('usuarioCargo.usuario', 'usuario')
      .innerJoinAndSelect('usuario.persona', 'persona')
      .select([
        'usuarioCargo.id',
        'usuarioCargo.idUsuario',
        'usuarioCargo.idCargo',
        'usuarioCargo.tipoAsignacion',
        'usuario.id',
        'persona.id',
        'persona.nombres',
        'persona.primerApellido',
        'persona.segundoApellido',
      ])
      .where(
        '(usuarioCargo.idUsuario = :idUsuario AND usuarioCargo.idCargo = :idCargo)',
        { idUsuario, idCargo }
      )

    return await query.getOne()
  }

  async obtenerDocumentosPendientesUsuarioCargo(
    idUsuario: string,
    idCargo: string,
    transaction?: EntityManager
  ) {
    const query = (transaction || this.dataSource)
      .getRepository(Documento)
      .createQueryBuilder('documento')
      .innerJoin(
        'documento.revisionDoc',
        'revisionDoc',
        'revisionDoc.idDocumento = documento.id'
      )
      .innerJoin('documento.usuarioPropietario', 'usuarioPropietario')
      .innerJoin('usuarioPropietario.persona', 'personaPropietario')
      .innerJoin(
        'revisionDoc.revisiones',
        'revision',
        'revision.nroCiclo = revisionDoc.cicloActual'
      )
      .innerJoin(
        'revision.participanteDoc',
        'participanteDoc',
        'participanteDoc.idUsuario = :idUsuario AND participanteDoc.idCargo = :idCargo',
        { idUsuario, idCargo }
      )
      .select([
        'documento.id',
        'documento.idUsuarioPropietario',
        'revisionDoc.id',
        'revisionDoc.cicloActual',
        'revision.id',
        'revision.nroCiclo',
        'revision.idParticipanteDoc',
        'usuarioPropietario.id',
        'personaPropietario.id',
        'personaPropietario.nombres',
        'personaPropietario.primerApellido',
        'personaPropietario.segundoApellido',
      ])
      .where('documento.estado IN (:...estadosDoc)', {
        estadosDoc: [
          EstadoDocumento.EN_REVISION,
          EstadoDocumento.PENDIENTE_ASOCIACION,
        ],
      })

    return await query.getMany()
  }
}
