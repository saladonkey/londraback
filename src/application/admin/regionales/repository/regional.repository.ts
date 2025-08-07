import { Injectable } from '@nestjs/common'
import { Brackets, DataSource, EntityManager } from 'typeorm'
import { Regional } from '../entity'
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity'
import { BaseRepository } from '../../../../common/base'
import { Status } from '../../../../common/constants'
import { FiltrosRegionalDto } from '../dto/filtro-regional.dto'
import { Parametro } from '../../../parametricas/entity'
import { RegionalEstado } from '../constant'

@Injectable()
export class RegionalRepository extends BaseRepository<Regional> {
  private LIMITE_TRUNCAR_NOMBRE_REGIONAL = 30

  constructor(protected dataSource: DataSource) {
    super(dataSource, Regional)
  }

  async contarRegionalesActivas(): Promise<number> {
    return await this.dataSource.getRepository(Regional).count({
      where: {
        estado: Status.ACTIVE,
      },
    })
  }

  async buscarPorId(id: string, transaction?: EntityManager) {
    return await this.dbObtenerRepo(transaction)
      .createQueryBuilder('regional')
      .leftJoinAndSelect(
        'regional.gestorCorrespondencia',
        'gestorCorrespondencia'
      )
      .where({ id: id })
      .getOne()
  }

  async listarConSinTruncamientoNombre(truncarNombre = false) {
    const query = this.dataSource
      .getTreeRepository(Regional)
      .createQueryBuilder('regional')
      .select([
        'regional.id AS id',
        'regional.estado AS estado',
        'regional.nombre AS nombre',
        'regional.nombre AS nombreCompleto',
        'regional.color AS color',
      ])

    if (!truncarNombre) {
      query.addSelect('regional.nombre', 'nombre')
    } else {
      query.addSelect(
        `CASE WHEN LENGTH(regional.nombre) > ${this.LIMITE_TRUNCAR_NOMBRE_REGIONAL} THEN TRIM(SUBSTRING(regional.nombre FROM 1 FOR ${this.LIMITE_TRUNCAR_NOMBRE_REGIONAL})) || '...' ELSE regional.nombre END`,
        'nombre'
      )
    }
    query.orderBy('regional.nombre', 'ASC')

    return await query.getRawMany()
  }

  async listar(paginacionQueryDto: FiltrosRegionalDto) {
    const {
      limite,
      saltar,
      filtro,
      orden,
      sentido,
      sigla,
      estadoGestor,
      estado,
    } = paginacionQueryDto
    const query = this.dataSource
      .getRepository(Regional)
      .createQueryBuilder('regional')
      .leftJoinAndSelect(
        'regional.gestorCorrespondencia',
        'gestorCorrespondencia'
      )
      .select([
        'regional.id',
        'regional.nombre',
        'regional.color',
        'regional.sigla',
        'gestorCorrespondencia.id',
        'gestorCorrespondencia.estado',
        'gestorCorrespondencia.gestorSalida',
        'regional.estado',
      ])
      .take(limite)
      .skip(saltar)

    switch (orden) {
      case 'nombre':
        query.addOrderBy('regional.nombre', sentido)
        break
      case 'sigla':
        query.addOrderBy('regional.sigla', sentido) // Cambio en el orden por sigla
        break
      case 'color':
        query.addOrderBy('regional.color', sentido)
        break
      case 'estadoGestor':
        query.addOrderBy('gestorCorrespondencia.estado', sentido)
        break
      case 'estado':
        query.addOrderBy('regional.estado', sentido)
        break
      default:
        query.orderBy('regional.id', 'DESC')
    }

    if (filtro) {
      this.whereUnaccent(query, 'regional.nombre', filtro, 'filtro')
    }
    if (sigla) {
      this.whereUnaccent(query, 'regional.sigla', sigla, 'sigla')
    }
    if (estadoGestor) {
      query.andWhere(
        new Brackets((qb) => {
          qb.orWhere('gestorCorrespondencia.estado = :estadoGestor', {
            estadoGestor: estadoGestor,
          })
        })
      )
    }
    if (estado) {
      query.andWhere(
        new Brackets((qb) => {
          qb.orWhere('regional.estado = :estado', {
            estado: estado,
          })
        })
      )
    }
    return await query.getManyAndCount()
  }

  async listarDatosGenerales(transaction?: EntityManager) {
    return await (
      transaction?.getRepository(Regional) ??
      this.dataSource.getRepository(Regional)
    )
      .createQueryBuilder('regional')
      .leftJoinAndSelect(
        'regional.gestorCorrespondencia',
        'gestorCorrespondencia'
      )
      .select([
        'regional.id',
        'regional.nombre',
        'regional.sigla',
        'regional.color',
        'gestorCorrespondencia.id',
      ])
      .andWhere('regional.estado = :estado', {
        estado: RegionalEstado.ACTIVO,
      })
      .getMany()
  }

  async buscarNombre(nombre: string, transaction?: EntityManager) {
    const nombreSinAcentos = nombre
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')

    return await (transaction || this.dataSource)
      .getRepository(Regional)
      .createQueryBuilder('regional')
      .where('LOWER(UNACCENT(regional.nombre)) = LOWER(:nombreSinAcentos)', {
        nombreSinAcentos,
      })
      .getOne()
  }

  async buscarPorSigla(sigla: string, transaction?: EntityManager) {
    return await (transaction || this.dataSource)
      .getRepository(Regional)
      .findOne({ where: { sigla: sigla } })
  }

  async buscarPorCodColorTema(
    codColorTema: string,
    transaction?: EntityManager
  ) {
    return await (transaction || this.dataSource)
      .getRepository(Regional)
      .findOne({
        where: { color: codColorTema, estado: RegionalEstado.ACTIVO },
      })
  }

  async crear(
    datos: {
      nombre: string
      sigla: string
      color: string
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<Regional> = new Regional({
      nombre: datos.nombre,
      sigla: datos.sigla,
      color: datos.color,
      usuarioCreacion: usuarioAuditoria,
    })
    return await this.dbCrearRegistro(datosGuardar, transaction)
  }
  async actualizar(
    id: string,
    datos: {
      nombre: string
      sigla: string
      color: string
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const regional: QueryDeepPartialEntity<Regional> = new Regional({
      ...datos,
      usuarioModificacion: usuarioAuditoria,
    })
    return await this.dbActualizarRegistro({ id }, regional, transaction)
  }
  async actualizarEstado(
    id: string,
    datos: { estado: string },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const regional: QueryDeepPartialEntity<Regional> = new Regional({
      ...datos,
      usuarioModificacion: usuarioAuditoria,
    })
    return await this.dbActualizarRegistro({ id }, regional, transaction)
  }

  async listarColoresDisponibles(colores: Parametro[]) {
    const todasRegionales = await this.dbObtenerRepo().find({
      select: { color: true },
      where: { estado: RegionalEstado.ACTIVO },
    })
    return colores.map((color) => {
      return {
        codigoColor: color.codigo,
        asignado: todasRegionales.some((reg) => reg.color === color.codigo),
      }
    })
  }

  async buscarPorCargo(idCargo: string) {
    return await this.dataSource
      .getRepository(Regional)
      .createQueryBuilder('regional')
      .innerJoinAndSelect(
        'regional.organismoRegionalList',
        'organismoRegionalList'
      )
      .innerJoinAndSelect('organismoRegionalList.organismo', 'organismo')
      .innerJoinAndSelect(
        'organismo.cargos',
        'cargos',
        'cargos.id = :idCargo',
        { idCargo }
      )
      .select([
        'regional.id',
        'organismoRegionalList.id',
        'organismo.id',
        'cargos.id',
      ])
      .getOne()
  }
}
