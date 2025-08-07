import { Injectable } from '@nestjs/common'
import { Brackets, DataSource, EntityManager } from 'typeorm'
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity'
import { BaseRepository } from '../../../../common/base'
import { Destinatario } from '../entity'
import { FiltrosDestinatarioDto } from '../dto/filtro-destinatario.dto'
import { CrearActualizarDestinatariosDto } from '../dto'
import { ParamTipoDestinatario } from '../../../../common/constants/parametro.enum'

@Injectable()
export class AdminDestinatarioRepository extends BaseRepository<Destinatario> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, Destinatario)
  }

  async buscarPorId(id: string, transaction?: EntityManager) {
    return await this.dbObtenerRepo(transaction)
      .createQueryBuilder('destinatario')
      .where({ id: id })
      .getOne()
  }

  async listar(paginacionQueryDto: FiltrosDestinatarioDto) {
    const {
      limite,
      saltar,
      filtro,
      orden,
      sentido,
      idEntidadGobBo,
      cargo,
      direccion,
      estado,
      idsTipoPersonaLista,
      idsEntidadLista,
    } = paginacionQueryDto
    const query = this.dataSource
      .getRepository(Destinatario)
      .createQueryBuilder('destinatario')
      .select([
        'destinatario.id',
        'destinatario.nombre',
        'destinatario.nombreEntidad',
        'destinatario.cargo',
        'destinatario.direccion',
        'destinatario.estado',
        'destinatario.tipo',
        'destinatario.idEntidadGobBo',
        'destinatario.habilitadoEnNido',
      ])
      .take(limite)
      .skip(saltar)
    switch (orden) {
      case 'nombre':
        query.addOrderBy('destinatario.nombre', sentido)
        break
      case 'nombreEntidad':
        query.addOrderBy('destinatario.nombreEntidad', sentido)
        break
      case 'cargo':
        query.addOrderBy('destinatario.cargo', sentido)
        break
      case 'direccion':
        query.addOrderBy('destinatario.direccion', sentido)
        break
      case 'estado':
        query.addOrderBy('destinatario.estado', sentido)
        break
      case 'habilitadoEnNido':
        query.addOrderBy('destinatario.habilitadoEnNido', sentido)
        break
      default:
        query.orderBy('destinatario.id', 'DESC')
    }

    if (filtro) {
      this.whereUnaccent(query, 'destinatario.nombre', filtro, 'filtro')
    }
    if (idEntidadGobBo) {
      query.andWhere(
        new Brackets((qb) => {
          qb.orWhere('destinatario.idEntidadGobBo = :idEntidadGobBo', {
            idEntidadGobBo: idEntidadGobBo,
          })
        })
      )
    }
    if (cargo) {
      this.whereUnaccent(query, 'destinatario.cargo', cargo, 'cargo')
    }

    if (idsTipoPersonaLista) {
      query.andWhere(`destinatario.tipo IN (:...idsTipoPersonaLista)`, {
        idsTipoPersonaLista: idsTipoPersonaLista,
      })
    }

    if (idsEntidadLista) {
      query.andWhere(`destinatario.nombreEntidad IN (:...idsEntidadLista)`, {
        idsEntidadLista: idsEntidadLista,
      })
    }

    if (direccion) {
      this.whereUnaccent(
        query,
        'destinatario.direccion',
        direccion,
        'direccion'
      )
    }
    if (estado) {
      query.andWhere(
        new Brackets((qb) => {
          qb.orWhere('destinatario.estado = :estado', {
            estado: estado,
          })
        })
      )
    }
    return await query.getManyAndCount()
  }

  async listarEntidades() {
    const query = this.dataSource
      .getRepository(Destinatario)
      .createQueryBuilder('destinatario')
      .select('destinatario.nombreEntidad as entidad')
      .where('destinatario.nombreEntidad IS NOT NULL')
      .distinct(true)
    return await query.getRawMany()
  }

  async listarTodos(paginacionQueryDto: FiltrosDestinatarioDto) {
    const { filtro, idEntidadGobBo, cargo, direccion } = paginacionQueryDto
    const query = this.dataSource
      .getRepository(Destinatario)
      .createQueryBuilder('destinatario')
      .select([
        'destinatario.id',
        'destinatario.nombre',
        'destinatario.nombreEntidad',
        'destinatario.idEntidadGobBo',
        'destinatario.cargo',
        'destinatario.direccion',
        'destinatario.estado',
        'destinatario.tipo',
      ])

    if (filtro) {
      this.whereUnaccent(query, 'destinatario.nombre', filtro, 'filtro')
    }
    if (idEntidadGobBo) {
      query.andWhere(
        new Brackets((qb) => {
          qb.orWhere('destinatario.idEntidadGobBo = :idEntidadGobBo', {
            idEntidadGobBo: idEntidadGobBo,
          })
        })
      )
    }
    if (cargo) {
      this.whereUnaccent(query, 'destinatario.cargo', cargo, 'cargo')
    }

    if (direccion) {
      this.whereUnaccent(
        query,
        'destinatario.direccion',
        direccion,
        'direccion'
      )
    }

    return await query.getMany()
  }

  async listarPorEntidadesPublicas(transaccion?: EntityManager) {
    const query = (transaccion || this.dataSource)
      .getRepository(Destinatario)
      .createQueryBuilder('destinatario')
      .select([
        'destinatario.id',
        'destinatario.estado',
        'destinatario.tipo',
        'destinatario.idEntidadGobBo',
        'destinatario.habilitadoEnNido',
      ])
      .where('destinatario.tipo = :tipo', {
        tipo: ParamTipoDestinatario.ENTIDAD_PUBLICA,
      })
      .andWhere('destinatario.idEntidadGobBo IS NOT NULL')

    return await query.getMany()
  }

  async buscarNombre(nombre: string, transaccion?: EntityManager) {
    return await (transaccion || this.dataSource)
      .getRepository(Destinatario)
      .findOne({ where: { nombre: nombre } })
  }

  async actualizar(
    id: string,
    datos: CrearActualizarDestinatariosDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const destinatario: QueryDeepPartialEntity<Destinatario> = new Destinatario(
      {
        tipo: datos.tipo,
        nombre: datos.nombre,
        direccion: datos.direccion || null,
        idEntidadGobBo: datos.idEntidadGobBo || null,
        nombreEntidad: datos.nombreEntidad || null,
        cargo: datos.cargo || null,
        usuarioModificacion: usuarioAuditoria,
      }
    )
    return await this.dbActualizarRegistro({ id }, destinatario, transaction)
  }

  async actualizarEnNido(
    id: string,
    usuarioAuditoria: string,
    estaNido: boolean,
    transaction?: EntityManager
  ) {
    const destinatario: QueryDeepPartialEntity<Destinatario> = new Destinatario(
      {
        habilitadoEnNido: estaNido,
        usuarioModificacion: usuarioAuditoria,
      }
    )
    return await this.dbActualizarRegistro({ id }, destinatario, transaction)
  }

  async crear(
    datos: CrearActualizarDestinatariosDto | Destinatario,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<Destinatario> = new Destinatario(
      {
        nombre: datos.nombre,
        idEntidadGobBo: datos.idEntidadGobBo,
        nombreEntidad: datos.nombreEntidad,
        cargo: datos.cargo,
        direccion: datos.direccion,
        tipo: datos.tipo,
        usuarioCreacion: usuarioAuditoria,
      }
    )
    return await this.dbCrearRegistro(datosGuardar, transaction)
  }
  async activarEstado(
    id: string,
    datos: { estado: string },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const destinatario: QueryDeepPartialEntity<Destinatario> = new Destinatario(
      {
        ...datos,
        usuarioModificacion: usuarioAuditoria,
      }
    )
    return await this.dbActualizarRegistro({ id }, destinatario, transaction)
  }
  async inactivarEstado(
    id: string,
    datos: { estado: string },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const destinatario: QueryDeepPartialEntity<Destinatario> = new Destinatario(
      {
        ...datos,
        usuarioModificacion: usuarioAuditoria,
      }
    )
    return await this.dbActualizarRegistro({ id }, destinatario, transaction)
  }

  async eliminarDestinatario(
    idDestinatario: string,
    transaction?: EntityManager
  ) {
    return await this.dbEliminarRegistro({ id: idDestinatario }, transaction)
  }
}
