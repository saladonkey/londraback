import { Injectable } from '@nestjs/common'
import { BaseRepository } from '../../../../common/base'
import { UsuarioSecretario } from '../entity'
import { DataSource, EntityManager } from 'typeorm'
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity'
import { CrearUsuarioSecretarioDto } from '../dto'
import { UsuarioSecretarioEstado } from '../constant'

@Injectable()
export class UsuarioSecretarioRepository extends BaseRepository<UsuarioSecretario> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, UsuarioSecretario)
  }

  async crear(
    datos: CrearUsuarioSecretarioDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<UsuarioSecretario> =
      new UsuarioSecretario({
        idUsuario: datos.idUsuario,
        idCargoAsignado: datos.idCargo,
        permisos: datos.permisos,
        usuarioCreacion: usuarioAuditoria,
      })

    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async buscarPorIdUsuario(idUsuario: string, transaction?: EntityManager) {
    return await this.dbObtenerRepo(transaction)
      .createQueryBuilder('usuarioSecretario')
      .select([
        'usuarioSecretario.idUsuario',
        'usuarioSecretario.idCargoAsignado',
        'usuarioSecretario.estado',
      ])
      .where('usuarioSecretario.idUsuario = :idUsuario', { idUsuario })
      .getMany()
  }

  async buscarAsignacionUsuarioSecretario(
    idUsuario: string,
    idCargo: string,
    transaction?: EntityManager
  ) {
    const query = this.dbObtenerRepo(transaction)
      .createQueryBuilder('usuarioSecretario')
      .select([
        'usuarioSecretario',
        'usuarioSecretario.idUsuario',
        'usuarioSecretario.idCargoAsignado',
        'usuarioSecretario.estado',
      ])
      .where('usuarioSecretario.idUsuario = :idUsuario', {
        idUsuario,
      })
      .andWhere('usuarioSecretario.idCargoAsignado = :idCargo', {
        idCargo,
      })

    return await query.getOne()
  }

  async activarUsuarioSecretario(
    idUsuarioSecretario: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    await (transaction || this.dataSource)
      .getRepository(UsuarioSecretario)
      .update(
        { id: idUsuarioSecretario },
        {
          estado: UsuarioSecretarioEstado.ACTIVO,
          usuarioModificacion: usuarioAuditoria,
        }
      )
  }

  async inactivarUsuarioSecretario(
    idUsuarioSecretario: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    await (transaction || this.dataSource)
      .getRepository(UsuarioSecretario)
      .update(
        { id: idUsuarioSecretario },
        {
          estado: UsuarioSecretarioEstado.INACTIVO,
          usuarioModificacion: usuarioAuditoria,
        }
      )
  }
}
