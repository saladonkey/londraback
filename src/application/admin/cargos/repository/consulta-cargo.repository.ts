import { Injectable } from '@nestjs/common'
import { Cargo } from '../entity'
import { Brackets, DataSource, EntityManager } from 'typeorm'
import { BaseRepository } from '../../../../common/base'
import { FiltrosListarCargosDto } from '../dto'
import { CargoEstado, UsuarioCargoEstado } from '../constant'
import {
  GrupoParam,
  ParamTipoAsignacionCargo,
  ParamTipoCargo,
} from '../../../../common/constants/parametro.enum'
import { UsuarioEstado } from '../../../../core/usuario/entity/usuario.entity'
import {
  OrganismoEstado,
  OrganismoRegionalEstado,
} from '../../organismos/constant'
import { RegionalEstado } from '../../regionales/constant'
import { PersonaEstado } from '../../../../core/usuario/entity/persona.entity'

@Injectable()
export class ConsultaCargoRepository extends BaseRepository<Cargo> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, Cargo)
  }

  /**
   * Devuelve la lista para el CRUD de Cargos (No se debe considerar el estado ACTIVO de las relaciones)
   * @param paginacionQueryDto
   * @returns
   */
  async listarCargos(paginacionQueryDto: FiltrosListarCargosDto) {
    const {
      limite,
      saltar,
      orden,
      sentido,
      idOrganismo,
      nombre,
      numeroAsignacion,
      modalidad,
      idRegional,
      estado,
      filtro,
      idsOrganismoLista,
      idsRegionalLista,
    } = paginacionQueryDto

    const query = this.dataSource
      .getRepository(Cargo)
      .createQueryBuilder('cargo')
      .innerJoinAndSelect('cargo.organismo', 'organismo')
      .leftJoinAndSelect('organismo.organismoRegional', 'organismoRegional')
      .leftJoinAndSelect('organismoRegional.regional', 'regional')
      .leftJoinAndSelect(
        'cargo.usuarioCargo',
        'usuarioCargo',
        'usuarioCargo.estado IN (:...estadoUC)',
        {
          estadoUC: [
            UsuarioCargoEstado.ACTIVO,
            UsuarioCargoEstado.PENDIENTE,
            UsuarioCargoEstado.AUSENTE,
          ],
        }
      )
      .leftJoinAndSelect('usuarioCargo.usuario', 'usuario')
      .leftJoinAndSelect('usuario.persona', 'persona')
      .select([
        'cargo.id',
        'cargo.nombre',
        'cargo.numeroAsignacion',
        'cargo.modalidad',
        'cargo.idOrganismo',
        'cargo.estado',
        'cargo.tipo',
        'organismo.nombre',
        'organismo.estado',
        'organismoRegional.id',
        'organismoRegional.idRegional',
        'regional.nombre',
        'regional.estado',
        'regional.color',
        'usuarioCargo.id',
        'usuarioCargo.tipoAsignacion',
        'usuarioCargo.estado',
        'usuario.id',
        'persona.nombres',
        'persona.primerApellido',
        'persona.segundoApellido',
      ])

    query.take(limite)
    query.skip(saltar)

    switch (orden) {
      case 'nombre':
        query.addOrderBy('cargo.nombre', sentido)
        break
      case 'numeroAsignacion':
        query.addOrderBy('cargo.numeroAsignacion', sentido)
        break
      case 'organismo':
        query.addOrderBy('organismo.nombre', sentido)
        break
      case 'regional':
        query.addOrderBy('regional.nombre', sentido)
        break
      case 'estado':
        query.addOrderBy('cargo.estado', sentido)
        break
      case 'modalidad':
        query.addOrderBy('cargo.modalidad', sentido)
        break
      default:
        query.addOrderBy('cargo.nombre', 'ASC')
    }

    if (idOrganismo) {
      query.andWhere(`cargo.idOrganismo = :idOrganismo`, { idOrganismo })
    }

    if (idsOrganismoLista && idsOrganismoLista.length > 0) {
      query.andWhere(
        new Brackets((qb) => {
          qb.orWhere('cargo.idOrganismo IN (:...idsOrganismos)', {
            idsOrganismos: idsOrganismoLista,
          })
        })
      )
    }

    if (nombre) {
      this.whereUnaccentMultiple(query, [
        {
          campo: 'cargo.nombre',
          alias: 'nombreCargo',
          filtro: nombre,
        },
        {
          campo: `CONCAT(' ', persona.nombres, ' ', persona.primerApellido, ' ', persona.segundoApellido)`,
          alias: 'nombrePersona',
          filtro: nombre,
        },
      ])
    }

    if (numeroAsignacion) {
      query.andWhere(`cargo.numeroAsignacion = :numeroAsignacion`, {
        numeroAsignacion,
      })
    }

    if (modalidad) {
      query.andWhere(`cargo.modalidad = :modalidad`, {
        modalidad,
      })
    }

    if (idRegional) {
      query.andWhere(`organismoRegional.idRegional = :idRegional`, {
        idRegional,
      })
    }

    if (idsRegionalLista && idsRegionalLista.length > 0) {
      query.andWhere(
        new Brackets((qb) => {
          qb.orWhere('organismoRegional.idRegional IN (:...idsRegionales)', {
            idsRegionales: idsRegionalLista,
          })
        })
      )
    }

    if (estado) {
      query.andWhere(`cargo.estado = :estado`, { estado })
    }

    if (filtro) {
      this.whereUnaccentMultiple(query, [
        { campo: 'cargo.nombre', alias: 'nombre', filtro },
        { campo: 'persona.nombres', alias: 'nombres', filtro },
        { campo: 'persona.primerApellido', alias: 'primerApellido', filtro },
        { campo: 'persona.segundoApellido', alias: 'segundoApellido', filtro },
      ])
    }

    return await query.getManyAndCount()
  }

  async listarTodosActivos(idRegional?: string) {
    const query = this.dataSource
      .getTreeRepository(Cargo)
      .createQueryBuilder('cargo')
      .innerJoinAndSelect('cargo.organismo', 'organismo')

    if (idRegional) {
      query.innerJoinAndSelect(
        'organismo.organismoRegional',
        'organismoRegional',
        'organismoRegional.idRegional = :idRegional',
        { idRegional }
      )
    }

    if (!idRegional) {
      query.innerJoinAndSelect(
        'organismo.organismoRegional',
        'organismoRegional'
      )
    }

    query
      .leftJoinAndSelect('cargo.usuarioCargo', 'usuarioCargo')
      .select([
        'cargo.id',
        'cargo.nombre',
        'cargo.idOrganismo',
        'cargo.numeroAsignacion',
        'usuarioCargo.id',
        'usuarioCargo.estado',
        'usuarioCargo.tipoAsignacion',
        'organismo.id',
        'organismoRegional.id',
        'organismoRegional.idRegional',
      ])
      .andWhere('cargo.estado = :estado', {
        estado: CargoEstado.ACTIVO,
      })

    query.orderBy('cargo.nombre')
    return await query.getMany()
  }

  // Obtiene cargos activos con o sin usuarios asignados
  async listarCargosConSinUsuariosAsignados(
    limite: number,
    filtro?: string,
    idRegional?: string,
    transaction?: EntityManager
  ) {
    const repo = this.dbObtenerRepo(transaction)

    const query = repo
      .createQueryBuilder('cargo')
      .innerJoinAndSelect('cargo.organismo', 'organismo')
      .innerJoinAndSelect('organismo.organismoRegional', 'organismoRegional')
      .leftJoinAndSelect(
        'cargo.usuarioCargo',
        'usuarioCargo',
        'usuarioCargo.estado IN (:...estadoUsuarioCargo) AND usuarioCargo.paramTipoAsignacion = :tipoAsignacion',
        {
          estadoUsuarioCargo: [
            UsuarioCargoEstado.ACTIVO,
            UsuarioCargoEstado.AUSENTE,
            UsuarioCargoEstado.PENDIENTE,
          ],
          tipoAsignacion: ParamTipoAsignacionCargo.TITULAR,
        }
      )
      .leftJoinAndSelect(
        'usuarioCargo.usuario',
        'usuario',
        'usuario.estado = :estadoUsuario',
        { estadoUsuario: UsuarioEstado.ACTIVE }
      )
      .leftJoinAndSelect(
        'usuario.persona',
        'persona',
        'persona.estado = :estadoPersona',
        { estadoPersona: PersonaEstado.ACTIVE }
      )
      .select([
        'cargo.id as id',
        `CASE WHEN persona.id IS NOT NULL THEN 
        CONCAT(CONCAT_WS(' ', cargo.nombre, cargo.numeroAsignacion), ' - ', CONCAT_WS(' ', persona.primer_apellido ,persona.segundo_apellido , persona.nombres))
        ELSE CONCAT_WS(' ', cargo.nombre, cargo.numeroAsignacion) END as nombre`,
      ])
      .where('cargo.estado = :estadoCargo', { estadoCargo: CargoEstado.ACTIVO })

    if (idRegional) {
      query.andWhere(`organismoRegional.idRegional = :idRegional`, {
        idRegional,
      })
    }

    if (filtro) {
      this.whereUnaccentMultiple(query, [
        {
          campo: `CONCAT(' ',cargo.nombre,' ', cargo.numeroAsignacion)`,
          alias: 'nombreCargo',
          filtro,
        },
        {
          campo: `CONCAT(' ', persona.primerApellido, ' ', persona.segundoApellido, ' ', persona.nombres)`,
          alias: 'nombrePersona',
          filtro,
        },
      ])
    }
    query.addOrderBy('cargo.nombre', 'ASC')
    query.take(limite)

    return await query.getRawMany()
  }

  async buscarCargoMAE() {
    return await this.dataSource
      .getRepository(Cargo)
      .createQueryBuilder('cargo')
      .select(['cargo.id', 'cargo.nombre'])
      .where('cargo.tipo = :tipo', { tipo: ParamTipoCargo.MAE })
      .getOne()
  }

  async buscarModalidadAndNumeroAsignacion(
    numeroAsignacion: string,
    modalidad: string,
    // idRegional: string,
    idCargo?: string
  ) {
    const query = this.dataSource
      .getRepository(Cargo)
      .createQueryBuilder('cargo')
      .innerJoinAndSelect('cargo.organismo', 'organismo')
      .select(['cargo.id', 'cargo.modalidad', 'cargo.numeroAsignacion'])
      .where('cargo.numeroAsignacion = :numeroAsignacion', { numeroAsignacion })
      .andWhere('cargo.modalidad =:modalidad', { modalidad })

    if (idCargo) {
      query.andWhere('cargo.id != :idCargo', { idCargo })
    }

    return await query.getOne()
  }

  async buscarPorId(id: string, transaction?: EntityManager) {
    return await this.dbTreeObtenerRepo(transaction)
      .createQueryBuilder('cargo')
      .leftJoinAndSelect('cargo.organismo', 'organismo')
      .leftJoinAndSelect('organismo.organismoRegional', 'organismoRegional')
      .leftJoinAndSelect('organismoRegional.regional', 'regional')
      .select([
        'cargo.id',
        'cargo.nombre',
        'cargo.idOrganismo',
        'cargo.estado',
        'cargo.tipo',
        'organismo.nombre',
        'organismoRegional.id',
        'organismoRegional.idRegional',
        'regional.nombre',
      ])
      .where('cargo.id = :id', { id })
      .getOne()
  }

  async buscarCargosConUsuariosPorRegional(
    idRegional: string,
    filtro?: string,
    transaction?: EntityManager
  ) {
    const query = (transaction || this.dataSource)
      .getRepository(Cargo)
      .createQueryBuilder('cargo')
      .innerJoinAndSelect(
        'cargo.usuarioCargo',
        'usuarioCargo',
        'usuarioCargo.estado IN (:...estadoUC)',
        {
          estadoUC: [UsuarioCargoEstado.ACTIVO],
        }
      )
      .leftJoinAndSelect(
        'usuarioCargo.paramTipoAsignacion',
        'paramTipoAsignacion',
        'paramTipoAsignacion.grupo = :grupoTAC',
        { grupoTAC: GrupoParam.TIPO_ASIGNACION_CARGO }
      )
      .innerJoinAndSelect('usuarioCargo.usuario', 'usuario')
      .innerJoinAndSelect('usuario.persona', 'persona')
      .innerJoinAndSelect(
        'cargo.organismo',
        'organismo',
        'organismo.estado = :estadoOrganismo',
        { estadoOrganismo: OrganismoEstado.ACTIVO }
      )
      .leftJoinAndSelect(
        'organismo.organismoRegional',
        'organismoRegional',
        'organismoRegional.estado = :estadoOrganismoRegional',
        { estadoOrganismoRegional: OrganismoRegionalEstado.ACTIVO }
      )
      .innerJoinAndSelect(
        'organismoRegional.regional',
        'regional',
        'regional.estado = :estadoRegional',
        {
          estadoRegional: RegionalEstado.ACTIVO,
        }
      )
      .select([
        'cargo.id',
        'cargo.nombre',
        'cargo.numeroAsignacion',
        'cargo.idOrganismo',
        'cargo.estado',
        'cargo.tipo',
        'organismo.nombre',
        'usuarioCargo.tipoAsignacion',
        'paramTipoAsignacion.nombre',
        'usuario.id',
        'persona.nombres',
        'persona.primerApellido',
        'persona.segundoApellido',
        'persona.genero',
        'persona.fotoPerfil',
        'organismoRegional.id',
        'organismoRegional.idRegional',
        'regional.id',
        'regional.nombre',
      ])
      .where('regional.id = :idRegional', { idRegional })

    if (filtro) {
      this.whereUnaccentMultiple(query, [
        { campo: 'cargo.nombre', alias: 'nombre', filtro },
        { campo: 'persona.nombres', alias: 'nombres', filtro },
        { campo: 'persona.primerApellido', alias: 'primerApellido', filtro },
        { campo: 'persona.segundoApellido', alias: 'segundoApellido', filtro },
      ])
    }

    return await query.getMany()
  }

  async buscarCargoMAEConUsuarioAsignado() {
    return await this.dataSource
      .getRepository(Cargo)
      .createQueryBuilder('cargo')
      .leftJoin(
        'cargo.usuarioCargo',
        'usuarioCargo',
        'usuarioCargo.estado = :estado',
        {
          estado: UsuarioCargoEstado.ACTIVO,
        }
      )
      .leftJoin('usuarioCargo.usuario', 'usuario')
      .leftJoin('usuario.persona', 'persona')
      .select([
        'cargo.id',
        'cargo.nombre',
        'usuarioCargo.id',
        'usuarioCargo.tipoAsignacion',
        'usuario.id',
        'persona.nombres',
        'persona.primerApellido',
        'persona.segundoApellido',
        'persona.genero',
        'persona.fotoPerfil',
      ])
      .where('cargo.tipo = :tipo', { tipo: ParamTipoCargo.MAE })
      .andWhere('usuarioCargo.estado = :estado', {
        estado: UsuarioCargoEstado.ACTIVO,
      })
      .getOne()
  }
}
