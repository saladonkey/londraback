import { Injectable } from '@nestjs/common'
import { Brackets, DataSource, DeepPartial, EntityManager } from 'typeorm'
import { Organismo } from '../entity'
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity'
import { BaseRepository } from '../../../../common/base'
import { FiltrosListarOrganismosDto } from '../dto'
import { ActualizarOrganismoDto } from '../dto'
import { OrganismoEstado } from '../constant'
import { ENTIDAD_CERO } from '../../../../common/constants'
import { Entidad } from '../../entidades/entity'

@Injectable()
export class OrganismoRepository extends BaseRepository<Organismo> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, Organismo)
    dataSource.getMetadata(Organismo).columns.map((x) => {
      if (x.databaseName === 'padreId') {
        x.isVirtual = false
      }
      if (x.databaseName === 'mpath') {
        x.isVirtual = false
      }
      return x
    })
  }

  async crear(
    datos: {
      nombre: string
      sigla: string
      idOrganismoPadre: string | null
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: DeepPartial<Organismo> = new Organismo({
      nombre: datos.nombre,
      sigla: datos.sigla,
      idOrganismoPadre: datos.idOrganismoPadre,
      padre: datos.idOrganismoPadre
        ? new Organismo({ id: datos.idOrganismoPadre })
        : undefined,
      usuarioCreacion: usuarioAuditoria,
    })
    return await this.dbTreeCrearRegistro(datosGuardar, transaction)
  }

  async listar(paginacionQueryDto: FiltrosListarOrganismosDto) {
    const {
      limite,
      saltar,
      orden,
      sentido,
      estado,
      idRegional,
      idsRegionalLista,
      ocultarPadre,
      excluirOrganismoYDependencias,
      idOrganismoSeleccionado,
      filtro,
    } = paginacionQueryDto

    const query = this.dataSource
      .getTreeRepository(Organismo)
      .createQueryBuilder('organismo')
      .leftJoinAndSelect('organismo.padre', 'padre')
      .leftJoinAndSelect('organismo.organismoRegional', 'organismoRegional')
      .leftJoinAndSelect('organismoRegional.regional', 'regional')
      .select([
        'organismo.id',
        'organismo.nombre',
        'organismo.sigla',
        'organismo.idOrganismoPadre',
        'organismo.estado',
        'organismoRegional.id',
        'regional.id',
        'regional.nombre',
        'regional.color',
        'regional.estado',
        'padre.id',
        'padre.sigla',
        'padre.nombre',
      ])
      .take(limite)
      .skip(saltar)
    switch (orden) {
      case 'nombre':
        query.orderBy('organismo.nombre', sentido)
        break
      case 'sigla':
        query.orderBy('organismo.sigla', sentido)
        break
      case 'estado':
        query.orderBy('organismo.estado', sentido)
        break
      default:
        query.orderBy('organismo.nombre', sentido)
        break
    }

    if (filtro) {
      this.whereUnaccentMultiple(query, [
        { campo: 'organismo.nombre', alias: 'nombre', filtro },
        { campo: 'organismo.sigla', alias: 'sigla', filtro },
      ])
    }

    if (estado) {
      query.andWhere('organismo.estado = :estado', { estado: estado })
    }

    if (idRegional && ocultarPadre) {
      query.andWhere('organismoRegional.idRegional = :regional', {
        regional: idRegional,
      })
    }

    if (idRegional && !ocultarPadre) {
      query.andWhere(
        '(organismoRegional.idRegional = :regional OR organismoRegional.idRegional IS NULL)',
        {
          regional: idRegional,
        }
      )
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
    if (ocultarPadre) {
      // mostramos todos los organismos que tengan padre
      query.andWhere('organismo.padreId IS NOT NULL')
    }

    // Ha de excluir el organismo seleccionado y sus dependencias para evitar dependencia circular
    if (idOrganismoSeleccionado && excluirOrganismoYDependencias) {
      query.andWhere((qb) => {
        const subQuery = qb
          .subQuery()
          .from(Organismo, 'organismo')
          .select('organismo.mpath')
          .where('organismo.id = :idOrganismo', {
            idOrganismo: idOrganismoSeleccionado,
          })
          .getQuery()
        return `organismo.mpath NOT ILIKE CONCAT(${subQuery}, '%')`
      })
    }

    query.orderBy('organismo.id', 'ASC')

    return await query.getManyAndCount()
  }

  async listarDesdeUnNodoMpath(mpath: string, transaction?: EntityManager) {
    return await (transaction || this.dataSource)
      .getRepository(Organismo)

      .createQueryBuilder('organismo')
      .innerJoinAndSelect('organismo.organismoRegional', 'organismoRegional')
      .select([
        'organismo.id as id',
        'organismo.nombre as nombre',
        'organismo.mpath as mpath',
        'organismo.sigla as sigla',
        'organismoRegional.idRegional as "idRegional"',
      ])
      .where('organismo.mpath like :mpath', { mpath: `${mpath}%` })
      .andWhere('organismo.estado = :estado', {
        estado: OrganismoEstado.ACTIVO,
      })
      .getRawMany()
  }

  async listarTodosActivos(idRegional?: string) {
    const query = this.dataSource
      .getTreeRepository(Organismo)
      .createQueryBuilder('organismo')
      .leftJoinAndSelect('organismo.comisiones', 'comisiones')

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

    query.orderBy('organismo.nombre')
    return await query.getMany()
  }

  // Obtener cantidad de organismos dependientes que dependen de sus hijos(esto no es valido dado que tendrian dependencia circular)
  // El resultado siempre deberia ser 0
  async obtenerCantidadOrganismosConDependenciaCircularDesdeMpath(
    mpath: string,
    idOrganismoPadre: string,
    transaction?: EntityManager
  ) {
    return await this.dbObtenerRepo(transaction)
      .createQueryBuilder('organismo')
      .where('organismo.mpath like :mpath', { mpath: `${mpath}%` })
      .andWhere('organismo.id = :idOrganismoPadre', {
        idOrganismoPadre,
      })
      .getCount()
  }

  /**
   * Busca los organismos dependientes directos del primer nivel del organismo inicial(nodo raiz).
   *
   * @param {string} idOrganismoInicial - El identificador del organismo inicial.
   * @param {EntityManager} [transaction] - La transacción actual (opcional).
   * @returns {Promise<Organismo[]>} - Una promesa que se resuelve con una lista de organismos dependientes.
   */
  async buscarDependientesPrimerNivelDelOrganismoInicial(
    idOrganismoInicial: string,
    transaction?: EntityManager
  ) {
    return await this.dbObtenerRepo(transaction)
      .createQueryBuilder('organismo')
      .where('organismo.padreId = :padreId', { padreId: idOrganismoInicial })
      .andWhere('organismo.estado = :estado', {
        estado: OrganismoEstado.ACTIVO,
      })
      .getMany()
  }

  async buscarPorId(id: string, transaction?: EntityManager) {
    return await this.dbObtenerRepo(transaction)
      .createQueryBuilder('organismo')
      .leftJoinAndSelect('organismo.organismoRegional', 'organismoRegional')
      .leftJoinAndSelect('organismoRegional.regional', 'regional')
      .select([
        'organismo.id',
        'organismo.nombre',
        'organismo.mpath',
        'organismo.sigla',
        'organismo.estado',
        'organismo.idOrganismoPadre',
        'organismoRegional.id',
        'regional.id',
        'regional.nombre',
        'regional.estado',
        'regional.sigla',
      ])
      .where({ id: id })
      .getOne()
  }

  async actualizar(
    idOrganismo: string,
    usuarioAuditoria: string,
    datos: ActualizarOrganismoDto,
    transaction?: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<Organismo> = new Organismo({
      nombre: datos.nombre,
      sigla: datos.sigla,
      mpath: datos.mpath,
      idOrganismoPadre: datos.idOrganismoPadre,
      usuarioModificacion: usuarioAuditoria,
      padre: datos.idOrganismoPadre
        ? new Organismo({ id: datos.idOrganismoPadre })
        : undefined,
    })
    return await this.dbTreeActualizarRegistro(
      { id: idOrganismo },
      datosGuardar,
      transaction
    )
  }

  async actualizarEstado(
    idOrganismo: string,
    usuarioAuditoria: string,
    estado: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<Organismo> = new Organismo({
      estado: estado,
      usuarioModificacion: usuarioAuditoria,
    })
    return await this.dbActualizarRegistro(
      { id: idOrganismo },
      datosGuardar,
      transaction
    )
  }

  async buscarPorNombre(
    nombre: string,
    idOrganismo?: string,
    idRegional?: string,
    transaction?: EntityManager
  ) {
    const query = (
      transaction?.getRepository(Organismo) ??
      this.dataSource.getRepository(Organismo)
    )
      .createQueryBuilder('organismo')
      .leftJoinAndSelect('organismo.organismoRegional', 'organismoRegional')
      .where({ nombre: nombre })

    if (idOrganismo) {
      query.andWhere('organismo.id != :idOrganismo', {
        idOrganismo: idOrganismo,
      })
    }

    if (idRegional) {
      query.andWhere('organismoRegional.idRegional = :idRegional', {
        idRegional: idRegional,
      })
    }

    return await query.getOne()
  }

  async listarPadresTree(organismo: Organismo, transaction?: EntityManager) {
    const repo = this.dbTreeObtenerRepo(transaction)

    return await repo.findAncestorsTree(organismo)
  }

  async listarPadres(organismo: Organismo, transaction?: EntityManager) {
    const repo = this.dbTreeObtenerRepo(transaction)
    return await repo.findAncestors(organismo)
  }

  async listarDependientes(organismo: Organismo, transaction?: EntityManager) {
    const repo = this.dbTreeObtenerRepo(transaction)
    return await repo.findDescendants(organismo)
  }

  async buscarPorSigla(
    sigla: string,
    idOrganismo?: string,
    idRegional?: string,
    transaction?: EntityManager
  ) {
    const query = (
      transaction?.getRepository(Organismo) ??
      this.dataSource.getRepository(Organismo)
    )
      .createQueryBuilder('organismo')
      .leftJoinAndSelect('organismo.organismoRegional', 'organismoRegional')
      .where({ sigla: sigla })

    if (idOrganismo) {
      query.andWhere('organismo.id != :idOrganismo', {
        idOrganismo: idOrganismo,
      })
    }

    if (idRegional) {
      query.andWhere('organismoRegional.idRegional = :idRegional', {
        idRegional: idRegional,
      })
    }

    return await query.getOne()
  }

  async listarOrganigrama(organismo: Organismo, transaction?: EntityManager) {
    const query = this.dbTreeObtenerRepo(transaction)
    const resultado = await query.findDescendantsTree(organismo, {
      relations: ['organismoRegional', 'organismoRegional.regional', 'padre'],
    })
    return resultado
  }

  async listarOrganigramaCargosUsuarios(
    organismo: Organismo,
    transaction?: EntityManager
  ) {
    const query = this.dbTreeObtenerRepo(transaction)
    const resultado = await query.findDescendantsTree(organismo, {
      relations: ['viewOrganismoRegional', 'cargos', 'cargos.viewUsuarioCargo'],
    })
    return resultado
  }

  async buscarOrganismoInicial(transaction?: EntityManager) {
    return await (
      transaction?.getRepository(Organismo) ??
      this.dataSource.getRepository(Organismo)
    )
      .createQueryBuilder('organismo')
      .where('organismo.idOrganismoPadre is null')
      .getOne()
  }

  async buscarEntidad(transaction?: EntityManager) {
    const repo = transaction
      ? transaction.getRepository(Entidad)
      : this.dataSource.getRepository(Entidad)

    return await repo
      .createQueryBuilder('entidad')
      .select([
        'entidad.id',
        'entidad.nombre',
        'entidad.sigla',
        'entidad.logo',
        'entidad.tipoInstancia',
        'entidad.completado',
      ])
      .where('entidad.id = :id', { id: ENTIDAD_CERO })
      .getOne()
  }
}
