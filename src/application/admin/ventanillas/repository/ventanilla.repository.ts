import { Injectable } from '@nestjs/common'
import { Brackets, DataSource, EntityManager, Equal, Not } from 'typeorm'
import { Ventanilla } from '../entity'
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity'
import { BaseRepository } from '../../../../common/base'
import { CrearVentanillaDto } from '../dto'
import { ActualizarVentanillaDto } from '../dto/actualizar-ventanilla-dto'
import { FiltrosVentanillaDto } from '../dto/filtro-ventanilla.dto'
import { Status, VENTANILLA_DIGITAL } from '../../../../common/constants'
import { TipoVentanilla } from '../constant'

@Injectable()
export class VentanillaRepository extends BaseRepository<Ventanilla> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, Ventanilla)
  }

  async contarVentanillasActivas(): Promise<number> {
    return await this.dataSource.getRepository(Ventanilla).count({
      where: {
        estado: Status.ACTIVE,
      },
    })
  }

  async buscarPorId(id: string, transaction?: EntityManager) {
    return await (transaction || this.dataSource)
      .getRepository(Ventanilla)
      .createQueryBuilder('ventanilla')
      .where({ id: id })
      .getOne()
  }

  async buscarPorIdConOrganismo(id: string, transaction?: EntityManager) {
    return await (transaction || this.dataSource)
      .getRepository(Ventanilla)
      .createQueryBuilder('ventanilla')
      .leftJoinAndSelect('ventanilla.organismo', 'organismo')
      .where({ id: id })
      .getOne()
  }

  async listar(paginacionQueryDto: FiltrosVentanillaDto) {
    const {
      limite,
      saltar,
      filtro,
      orden,
      sentido,
      idRegional,
      idsRegionalLista,
      idOrganismo,
      idsOrganismoLista,
      direccion,
      estado,
      excluirVentanillaDigital,
    } = paginacionQueryDto
    const query = this.dataSource
      .getRepository(Ventanilla)
      .createQueryBuilder('ventanilla')
      .leftJoinAndSelect('ventanilla.regional', 'regional')
      .leftJoinAndSelect('ventanilla.organismo', 'organismo')
      .select([
        'ventanilla.id',
        'ventanilla.idOrganismo',
        'ventanilla.nombre',
        'ventanilla.direccion',
        'ventanilla.tipo',
        'ventanilla.estado',
        'ventanilla.idRegional',
        'regional.id',
        'regional.nombre',
        'regional.estado',
        'regional.color',
        'organismo.id',
        'organismo.nombre',
        'organismo.estado',
      ])
      //.where('ventanilla.idOrganismo is not null')
      .take(limite)
      .skip(saltar)

    switch (orden) {
      case 'idRegional':
        query.addOrderBy('ventanilla.idRegional', sentido)
        break
      case 'idOrganismo':
        query.addOrderBy('ventanilla.idOrganismo', sentido)
        break
      case 'nombre':
        query.addOrderBy('ventanilla.nombre', sentido)
        break
      case 'direccion':
        query.addOrderBy('ventanilla.direccion', sentido)
        break
      case 'tipo':
        query.addOrderBy('ventanilla.tipo', sentido)
        break
      case 'estado':
        query.addOrderBy('ventanilla.estado', sentido)
        break
      default:
        query.orderBy('ventanilla.id', 'DESC')
    }

    if (filtro) {
      this.whereUnaccent(query, 'ventanilla.nombre', filtro, 'filtro')
    }
    if (direccion) {
      this.whereUnaccent(query, 'ventanilla.direccion', direccion, 'direccion')
    }
    if (excluirVentanillaDigital) {
      query.andWhere(
        new Brackets((qb) => {
          qb.andWhere('ventanilla.tipo != :tipoVentanilla', {
            tipoVentanilla: TipoVentanilla.DIGITAL,
          })
        })
      )
    }
    //FILTROS
    if (idRegional) {
      query.andWhere(
        new Brackets((qb) => {
          qb.orWhere('ventanilla.idRegional = :idRegional', {
            idRegional: idRegional,
          })
        })
      )
    }
    if (idsRegionalLista && idsRegionalLista.length > 0) {
      query.andWhere(
        new Brackets((qb) => {
          qb.orWhere('ventanilla.idRegional IN (:...idsRegionales)', {
            idsRegionales: idsRegionalLista,
          })
        })
      )
    }
    if (idOrganismo) {
      query.andWhere(
        new Brackets((qb) => {
          qb.orWhere('ventanilla.idOrganismo = :idOrganismo', {
            idOrganismo: idOrganismo,
          })
        })
      )
    }
    if (idsOrganismoLista && idsOrganismoLista.length > 0) {
      query.andWhere(
        new Brackets((qb) => {
          qb.orWhere('ventanilla.idOrganismo IN (:...idsOrganismos)', {
            idsOrganismos: idsOrganismoLista,
          })
        })
      )
    }
    if (estado) {
      query.andWhere(
        new Brackets((qb) => {
          qb.orWhere('ventanilla.estado = :estado', {
            estado: estado,
          })
        })
      )
    }
    return await query.getManyAndCount()
  }

  async listarTodasVentanillas(
    mostrarVentanillaDigital: boolean,
    transaction?: EntityManager
  ) {
    const repo = (transaction || this.dataSource).getRepository(Ventanilla)

    const query = repo
      .createQueryBuilder('ventanilla')
      .leftJoinAndSelect('ventanilla.regional', 'regional')
      .leftJoinAndSelect('ventanilla.organismo', 'organismo')
      .select([
        'ventanilla.id',
        'ventanilla.idOrganismo',
        'ventanilla.nombre',
        'ventanilla.direccion',
        'ventanilla.tipo',
        'ventanilla.estado',
        'ventanilla.idRegional',
        'regional.id',
        'regional.nombre',
        'organismo.id',
        'organismo.nombre',
      ])
      .where('ventanilla.estado = :estado', {
        estado: Status.ACTIVE,
      })

    if (mostrarVentanillaDigital) {
      query.andWhere('ventanilla.tipo = :tipo', {
        tipo: TipoVentanilla.DIGITAL,
      })
    } else {
      query.andWhere('ventanilla.tipo = :tipo', {
        tipo: TipoVentanilla.FISICA,
      })
    }

    return await query.getMany()
  }

  async buscarNombre(
    nombre: string,
    idRegional: string,
    transaction?: EntityManager
  ) {
    const repo = (transaction || this.dataSource).getRepository(Ventanilla)

    return await repo
      .createQueryBuilder('ventanilla')
      .where('LOWER(ventanilla.nombre) = LOWER(:nombre)', {
        nombre: nombre.toLowerCase(),
      })
      .andWhere('ventanilla.idRegional = :idRegional', { idRegional })
      .getOne()
  }

  async buscarPorDireccion(
    direccion: string,
    idRegional: string,
    transaction?: EntityManager
  ) {
    const repo = (transaction || this.dataSource).getRepository(Ventanilla)

    return await repo
      .createQueryBuilder('ventanilla')
      .where('ventanilla.direccion = :direccion', {
        direccion,
      })
      .andWhere('ventanilla.idRegional = :idRegional', { idRegional })
      .getOne()
  }

  async actualizar(
    id: string,
    ventanillaDto: ActualizarVentanillaDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const ventanilla: QueryDeepPartialEntity<Ventanilla> = new Ventanilla({
      ...ventanillaDto,
      usuarioModificacion: usuarioAuditoria,
    })
    return await this.dbActualizarRegistro({ id }, ventanilla, transaction)
  }

  async crear(
    datos: CrearVentanillaDto,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<Ventanilla> = new Ventanilla({
      nombre: datos.nombre,
      direccion: datos.direccion,
      idRegional: datos.idRegional,
      idOrganismo: datos.idOrganismo,
      usuarioCreacion: usuarioAuditoria,
    })
    return await this.dbCrearRegistro(datosGuardar, transaction)
  }
  async activarEstado(
    id: string,
    datos: { estado: string },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const ventanilla: QueryDeepPartialEntity<Ventanilla> = new Ventanilla({
      ...datos,
      usuarioModificacion: usuarioAuditoria,
    })
    return await this.dbActualizarRegistro({ id }, ventanilla, transaction)
  }
  async inactivarEstado(
    id: string,
    datos: { estado: string },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const ventanilla: QueryDeepPartialEntity<Ventanilla> = new Ventanilla({
      ...datos,
      usuarioModificacion: usuarioAuditoria,
    })
    return await this.dbActualizarRegistro({ id }, ventanilla, transaction)
  }

  async buscarVentanillasPorOrganismo(
    idOrganismo: string,
    transaction?: EntityManager
  ) {
    const repo = (transaction || this.dataSource).getRepository(Ventanilla)

    return await repo
      .createQueryBuilder('ventanilla')
      .where('ventanilla.idOrganismo = :idOrganismo', { idOrganismo })
      .getMany()
  }

  async actualizarRegionalVentanillas(
    idRegional: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosActualizar: QueryDeepPartialEntity<Ventanilla> = new Ventanilla({
      idRegional,
      usuarioModificacion: usuarioAuditoria,
    })
    return await this.dbActualizarRegistro(
      {
        idRegional: Not(Equal(idRegional)),
      },
      datosActualizar,
      transaction
    )
  }

  async buscarVentanillaDigital(transaction?: EntityManager) {
    const repo = (transaction || this.dataSource).getRepository(Ventanilla)

    return await repo
      .createQueryBuilder('ventanilla')
      .where('ventanilla.id = :idVentanilla', {
        idVentanilla: VENTANILLA_DIGITAL,
      })
      .getOne()
  }
}
