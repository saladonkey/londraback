import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { BaseRepository } from '../../../../common/base'
import { Cargo, UsuarioCargo } from '../../cargos/entity'
import { CargoEstado, UsuarioCargoEstado } from '../../cargos/constant'
import { Usuario } from '../../../../core/usuario/entity/usuario.entity'
import { GestorCorrespondencia } from '../../gestores-correspondencia/entity'
import { GestorCorrespondenciaEstado } from '../../gestores-correspondencia/constant'
import { Ventanilla } from '../../ventanillas/entity'
import { VentanillaEstado } from '../../ventanillas/constant'
import { UsuarioSecretario } from '../../usuarios-internos/entity'
import { UsuarioSecretarioEstado } from '../../usuarios-internos/constant'
import { ComisionUsuario, Organismo } from '../../organismos/entity'
import {
  ComisionUsuarioEstado,
  OrganismoEstado,
} from '../../organismos/constant'
import { Regional } from '../../regionales/entity'
import { RegionalEstado } from '../../regionales/constant'
import {
  Rol,
  RolEstado,
} from '../../../../core/authorization/entity/rol.entity'
import {
  UsuarioRol,
  UsuarioRolEstado,
} from '../../../../core/authorization/entity/usuario-rol.entity'

@Injectable()
export class AsignacionRepository extends BaseRepository<Usuario> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, Usuario)
  }

  async buscarCargoTitularActivo(
    idUsuario: string,
    transaction?: EntityManager
  ) {
    return await (transaction || this.dataSource)
      .getRepository(UsuarioCargo)
      .createQueryBuilder('usuarioCargo')
      .innerJoinAndSelect('usuarioCargo.cargo', 'cargo')
      .innerJoinAndSelect('cargo.organismo', 'organismo')
      .innerJoinAndSelect('organismo.organismoRegional', 'organismoRegional')
      .select([
        'usuarioCargo.id',
        'usuarioCargo.idUsuario',
        'usuarioCargo.estado',
        'usuarioCargo.paramTipoAsignacion',
        'cargo.id',
        'organismo.id',
        'organismoRegional.id',
        'organismoRegional.idRegional',
      ])
      .where('usuarioCargo.idUsuario = :idUsuario', { idUsuario })
      .andWhere('usuarioCargo.estado IN (:...estado)', {
        estado: [
          UsuarioCargoEstado.ACTIVO,
          UsuarioCargoEstado.AUSENTE,
          UsuarioCargoEstado.PENDIENTE,
        ],
      })
      .getOne()
  }

  async listarTodosGestoresActivos(
    idRegional: string,
    soloGestorSalida: boolean,
    soloGestorCorrespondencia: boolean,
    idGestor?: string,
    transaction?: EntityManager
  ) {
    const query = (transaction || this.dataSource)
      .getRepository(GestorCorrespondencia)
      .createQueryBuilder('gestor')
      .select(['gestor.id', 'gestor.nombre', 'gestor.idRegional'])
      .andWhere('gestor.estado = :estado', {
        estado: GestorCorrespondenciaEstado.ACTIVO,
      })

    if (idRegional) {
      query.andWhere('gestor.idRegional = :idRegional', { idRegional })
    }

    if (idGestor) {
      query.andWhere('gestor.id = :idGestor', { idGestor })
    }

    if (soloGestorSalida) {
      query.andWhere('gestor.gestorSalida = :gestorSalida', {
        gestorSalida: true,
      })
    }

    if (soloGestorCorrespondencia) {
      query.andWhere('gestor.gestorSalida = :gestorSalida', {
        gestorSalida: false,
      })
    }

    query.orderBy('gestor.nombre')
    return await query.getMany()
  }

  async listarTodasVentanillasActivas(
    idRegional: string,
    idVentanilla?: string,
    transaction?: EntityManager
  ) {
    const query = (transaction || this.dataSource)
      .getRepository(Ventanilla)
      .createQueryBuilder('ventanilla')
      .select(['ventanilla.id', 'ventanilla.nombre', 'ventanilla.idRegional'])
      .andWhere('ventanilla.estado = :estado', {
        estado: VentanillaEstado.ACTIVO,
      })

    if (idRegional) {
      query.andWhere('ventanilla.idRegional = :idRegional', { idRegional })
    }

    if (idVentanilla) {
      query.andWhere('ventanilla.id = :idVentanilla', { idVentanilla })
    }

    query.orderBy('ventanilla.nombre')
    return await query.getMany()
  }

  async buscarUsuariosSecretarioActivos(
    idUsuario: string,
    transaction?: EntityManager
  ) {
    return await (transaction || this.dataSource)
      .getRepository(UsuarioSecretario)
      .createQueryBuilder('usuarioSecretario')
      .select([
        'usuarioSecretario.id',
        'usuarioSecretario.estado',
        'usuarioSecretario.idUsuario',
        'usuarioSecretario.idCargoAsignado',
      ])
      .where('usuarioSecretario.idUsuario = :idUsuario', { idUsuario })
      .andWhere('usuarioSecretario.estado = :estado', {
        estado: UsuarioSecretarioEstado.ACTIVO,
      })
      .getMany()
  }

  /**
   * Devuelve todos los cargos ACTIVOS (con o sin usuarios asignados).
   * Además, si un cargo estuviera asignado a un usuario el resultado contiene solamente las asignaciones ACTIVAS
   * @param filtro
   * @param transaction
   * @returns
   */
  async listarTodosCargosActivos(
    filtro: {
      idRegional?: string
      idCargo?: string
    },
    transaction?: EntityManager
  ) {
    const query = (transaction || this.dataSource)
      .getRepository(Cargo)
      .createQueryBuilder('cargo')
      .innerJoinAndSelect('cargo.organismo', 'organismo')

    if (filtro.idRegional) {
      query.innerJoinAndSelect(
        'organismo.organismoRegional',
        'organismoRegional',
        'organismoRegional.idRegional = :idRegional',
        { idRegional: filtro.idRegional }
      )
    }

    if (!filtro.idRegional) {
      query.innerJoinAndSelect(
        'organismo.organismoRegional',
        'organismoRegional'
      )
    }

    query.leftJoinAndSelect(
      'cargo.usuarioCargo',
      'usuarioCargo',
      'usuarioCargo.estado IN (:...estadoUC)',
      {
        estadoUC: [
          UsuarioCargoEstado.ACTIVO,
          UsuarioCargoEstado.AUSENTE,
          UsuarioCargoEstado.PENDIENTE,
        ],
      }
    )

    query
      .select([
        'cargo.id',
        'cargo.nombre',
        'cargo.idOrganismo',
        'cargo.numeroAsignacion',
        'usuarioCargo.id',
        'usuarioCargo.estado',
        'usuarioCargo.idUsuario',
        'usuarioCargo.tipoAsignacion',
        'organismo.id',
        'organismoRegional.id',
        'organismoRegional.idRegional',
      ])
      .andWhere('cargo.estado = :estado', {
        estado: CargoEstado.ACTIVO,
      })

    if (filtro.idCargo) {
      query.andWhere('cargo.id = :idCargo', { idCargo: filtro.idCargo })
    }

    query.orderBy('cargo.nombre')
    return await query.getMany()
  }

  async buscarUsuariosCargoActivos(
    idUsuario: string,
    transaction?: EntityManager
  ) {
    return await (transaction || this.dataSource)
      .getRepository(UsuarioCargo)
      .createQueryBuilder('usuarioCargo')
      .innerJoinAndSelect('usuarioCargo.cargo', 'cargo')
      .select([
        'usuarioCargo.id',
        'usuarioCargo.estado',
        'usuarioCargo.idUsuario',
        'usuarioCargo.tipoAsignacion',
        'usuarioCargo.idCargo',
        'cargo.id',
        'cargo.idOrganismo',
      ])
      .where('usuarioCargo.idUsuario = :idUsuario', { idUsuario })
      .andWhere('usuarioCargo.estado IN (:...estado)', {
        estado: [
          UsuarioCargoEstado.ACTIVO,
          UsuarioCargoEstado.AUSENTE,
          UsuarioCargoEstado.PENDIENTE,
        ],
      })
      .getMany()
  }

  async listarTodasRegionalesActivas(transaction?: EntityManager) {
    return await (transaction || this.dataSource)
      .getTreeRepository(Regional)
      .createQueryBuilder('regional')
      .select([
        'regional.id',
        'regional.nombre',
        'regional.sigla',
        'regional.color',
      ])
      .andWhere('regional.estado = :estado', {
        estado: RegionalEstado.ACTIVO,
      })
      .orderBy('regional.nombre')
      .getMany()
  }

  async listarTodosOrganismosActivos(
    filtro: {
      idRegional: string
      idOrganismo?: string
    },
    transaction?: EntityManager
  ) {
    const query = (transaction || this.dataSource)
      .getRepository(Organismo)
      .createQueryBuilder('organismo')
      .leftJoinAndSelect('organismo.comisiones', 'comisiones')

    query.innerJoinAndSelect(
      'organismo.organismoRegional',
      'organismoRegional',
      'organismoRegional.idRegional = :idRegional',
      { idRegional: filtro.idRegional }
    )

    query
      .select([
        'organismo.id',
        'organismo.nombre',
        'organismo.sigla',
        'comisiones.id',
        'comisiones.idUsuario',
        'comisiones.estado',
        'organismoRegional.id',
        'organismoRegional.idRegional',
      ])
      .andWhere('organismo.estado = :estado', {
        estado: OrganismoEstado.ACTIVO,
      })

    if (filtro.idOrganismo) {
      query.andWhere('organismo.id = :idOrganismo', {
        idOrganismo: filtro.idOrganismo,
      })
    }

    query.orderBy('organismo.nombre')
    return await query.getMany()
  }

  async buscarComisionesActivas(
    idUsuario: string,
    transaction?: EntityManager
  ) {
    return await (transaction || this.dataSource)
      .getRepository(ComisionUsuario)
      .createQueryBuilder('comisionUsuario')
      .select([
        'comisionUsuario.id',
        'comisionUsuario.estado',
        'comisionUsuario.idUsuario',
        'comisionUsuario.idOrganismo',
      ])
      .where('comisionUsuario.idUsuario = :idUsuario', { idUsuario })
      .andWhere('comisionUsuario.estado = :estado', {
        estado: ComisionUsuarioEstado.ACTIVO,
      })
      .getMany()
  }

  async buscarOrganismoActivo(
    idOrganismo: string,
    transaction?: EntityManager
  ) {
    return await (transaction || this.dataSource)
      .getRepository(Organismo)
      .createQueryBuilder('organismo')
      .innerJoinAndSelect('organismo.organismoRegional', 'organismoRegional')
      .select([
        'organismo.id',
        'organismo.estado',
        'organismoRegional.id',
        'organismoRegional.idRegional',
      ])
      .where('organismo.id = :idOrganismo', { idOrganismo })
      .andWhere('organismo.estado = :estado', {
        estado: ComisionUsuarioEstado.ACTIVO,
      })
      .getOne()
  }

  async listarTodosRolesActivos(
    filtro: {
      idRol: string[]
    },
    transaction?: EntityManager
  ) {
    return await (transaction || this.dataSource)
      .getRepository(Rol)
      .createQueryBuilder('rol')
      .select(['rol.id', 'rol.rol', 'rol.nombre'])
      .where('rol.estado = :estado', { estado: RolEstado.ACTIVE })
      .andWhere('rol.id IN (:...idRol)', {
        idRol: filtro.idRol,
      })
      .orderBy('rol.rol')
      .getMany()
  }

  async buscarUsuariosRolesActivos(
    idUsuario: string,
    transaction?: EntityManager
  ) {
    return await (transaction || this.dataSource)
      .getRepository(UsuarioRol)
      .createQueryBuilder('usuarioRol')
      .select([
        'usuarioRol.id',
        'usuarioRol.idUsuario',
        'usuarioRol.idRol',
        'usuarioRol.estado',
      ])
      .where('usuarioRol.idUsuario = :idUsuario', { idUsuario })
      .andWhere('usuarioRol.estado = :estadoUR', {
        estadoUR: UsuarioRolEstado.ACTIVE,
      })
      .getMany()
  }
}
