import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity'
import {
  BaseEntity,
  Brackets,
  DataSource,
  DeepPartial,
  EntityManager,
  EntityTarget,
  FindOneOptions,
  FindOptionsWhere,
  Repository,
  SelectQueryBuilder,
  TreeRepository,
} from 'typeorm'
import { LoggerService } from '../../core/logger'
import { ParamsUnaccentMultipleDto } from '../dto/params-unaccent-multiple'
import dayjs from 'dayjs'

export class BaseRepository<E extends BaseEntity> {
  protected dataSource: DataSource
  protected entityTarget: EntityTarget<E>
  protected logger: LoggerService

  constructor(dataSource: DataSource, entityTarget: EntityTarget<E>) {
    this.dataSource = dataSource
    this.entityTarget = entityTarget
    this.logger = LoggerService.getInstance()
  }

  protected dbObtenerRepo(transaction?: EntityManager): Repository<E> {
    const repo = transaction
      ? transaction.getRepository(this.entityTarget)
      : this.dataSource.getRepository(this.entityTarget)
    return repo
  }

  protected dbTreeObtenerRepo(transaction?: EntityManager): TreeRepository<E> {
    const treeRepo = transaction
      ? transaction.getTreeRepository(this.entityTarget)
      : this.dataSource.getTreeRepository(this.entityTarget)
    return treeRepo
  }

  protected async dbCrearRegistro(
    datosCrear: QueryDeepPartialEntity<E>,
    transaction?: EntityManager
  ): Promise<{ id: string }> {
    const repo = this.dbObtenerRepo(transaction)
    const insertResult = await repo.insert(datosCrear)
    const idRegistro: string = insertResult.identifiers[0].id
    return { id: idRegistro }
  }

  protected async dbCrearRegistroEnLote(
    datosCrear: Array<QueryDeepPartialEntity<E>>,
    transaction?: EntityManager
  ): Promise<Array<{ id: string }>> {
    const repo = this.dbObtenerRepo(transaction)
    const insertResult = await repo.insert(datosCrear)
    const idRegistroList = insertResult.identifiers.map((resultItem) => ({
      id: resultItem.id,
    }))
    return idRegistroList
  }

  protected async dbTreeCrearRegistro(
    datosCrear: DeepPartial<E>,
    transaction?: EntityManager
  ): Promise<{ id: string }> {
    const repo = this.dbTreeObtenerRepo(transaction)
    const insertResult = await repo.save(datosCrear)
    // eslint-disable-next-line
    // @ts-ignore
    const idRegistro: string = insertResult.id
    return { id: idRegistro }
  }

  protected async dbBuscarRegistro(
    consulta: FindOneOptions<E>,
    transaction?: EntityManager
  ): Promise<E | null> {
    const repo = this.dbObtenerRepo(transaction)
    return await repo.findOne(consulta)
  }

  protected async dbActualizarRegistro(
    criterio: FindOptionsWhere<E>,
    datosActualizar: QueryDeepPartialEntity<E>,
    transaction?: EntityManager
  ): Promise<void> {
    const repo = this.dbObtenerRepo(transaction)
    await repo.update(criterio, datosActualizar)
  }

  protected async dbTreeActualizarRegistro(
    criterio: FindOptionsWhere<E>,
    datosActualizar: QueryDeepPartialEntity<E>,
    transaction?: EntityManager
  ): Promise<void> {
    const repo = this.dbTreeObtenerRepo(transaction)
    await repo.update(criterio, datosActualizar)
  }

  protected async dbEliminarRegistro(
    criterio: FindOptionsWhere<E>,
    transaction?: EntityManager
  ): Promise<void> {
    const repo = this.dbObtenerRepo(transaction)
    await repo.delete(criterio)
  }

  protected whereUnaccent(
    query: SelectQueryBuilder<E | any>,
    campo: string,
    filtro: string,
    alias: string
  ): SelectQueryBuilder<E> {
    const schema = process.env.DB_SCHEMA
    return query.andWhere(
      new Brackets((qb) => {
        qb.orWhere(
          `${schema}.custom_unaccent(${campo}) ilike ${schema}.custom_unaccent(:${alias})`,
          {
            [alias]: `%${filtro}%`,
          }
        )
        qb.orWhere(
          `to_tsvector('spanish', ${schema}.custom_unaccent(${campo})) @@ plainto_tsquery('spanish', ${schema}.custom_unaccent(:${alias}))`,
          {
            [alias]: `%${filtro}%`,
          }
        )
      })
    )
  }

  protected whereUnaccentMultiple(
    query: SelectQueryBuilder<E | any>,
    condiciones: ParamsUnaccentMultipleDto[]
  ): SelectQueryBuilder<E> {
    const schema = process.env.DB_SCHEMA
    return query.andWhere(
      new Brackets((qb) => {
        condiciones.forEach(({ campo, alias, filtro }) => {
          qb.orWhere(
            `${schema}.custom_unaccent(${campo}) ilike ${schema}.custom_unaccent(:${alias})`,
            {
              [alias]: `%${filtro}%`,
            }
          )
          qb.orWhere(
            `to_tsvector('spanish', ${schema}.custom_unaccent(${campo})) @@ plainto_tsquery('spanish', ${schema}.custom_unaccent(:${alias}))`,
            {
              [alias]: `%${filtro}%`,
            }
          )
        })
      })
    )
  }

  protected filtroSinAcentoJsonbConObjetoMultiple(
    query: SelectQueryBuilder<E | any>,
    campoJsonb: string,
    campo: string,
    subCampos: string[], // Lista de subcampos
    filtro: string,
    alias: string
  ): SelectQueryBuilder<E> {
    return query.andWhere(
      new Brackets((qb) => {
        subCampos.forEach((subCampo) => {
          qb.orWhere(
            `EXISTS (
              SELECT 1 FROM jsonb_array_elements(${campoJsonb}) AS valorFiltro
              WHERE ${process.env.DB_SCHEMA}.custom_unaccent(LOWER(valorFiltro->'${campo}'->>'${subCampo}')) ILIKE ${process.env.DB_SCHEMA}.custom_unaccent(:${alias})
            )`,
            {
              [alias]: `%${filtro.toLowerCase()}%`,
            }
          )
          qb.orWhere(
            `EXISTS (
              SELECT 1 FROM jsonb_array_elements(${campoJsonb}) AS valorFiltro
              WHERE to_tsvector('spanish', ${process.env.DB_SCHEMA}.custom_unaccent(LOWER(valorFiltro->'${campo}'->>'${subCampo}'))) @@ plainto_tsquery('spanish', ${process.env.DB_SCHEMA}.custom_unaccent(:${alias}))
            )`,
            {
              [alias]: `${filtro.toLowerCase()}`,
            }
          )
        })
      })
    )
  }

  protected filtroSinAcentoJsonbSimple(
    query: SelectQueryBuilder<E | any>,
    campoJsonb: string,
    campo: string,
    filtro: string,
    alias: string
  ): SelectQueryBuilder<E> {
    return query.andWhere(
      new Brackets((qb) => {
        qb.orWhere(
          `EXISTS (
            SELECT 1 FROM jsonb_array_elements(${campoJsonb}) AS valorFiltro
            WHERE ${process.env.DB_SCHEMA}.custom_unaccent(LOWER(valorFiltro->>'${campo}')) ILIKE ${process.env.DB_SCHEMA}.custom_unaccent(:${alias})
          )`,
          {
            [alias]: `%${filtro.toLowerCase()}%`,
          }
        )
        qb.orWhere(
          `EXISTS (
            SELECT 1 FROM jsonb_array_elements(${campoJsonb}) AS valorFiltro
            WHERE to_tsvector('spanish', ${process.env.DB_SCHEMA}.custom_unaccent(LOWER(valorFiltro->>'${campo}'))) @@ plainto_tsquery('spanish', ${process.env.DB_SCHEMA}.custom_unaccent(:${alias}))
          )`,
          {
            [alias]: `${filtro.toLowerCase()}`,
          }
        )
      })
    )
  }

  protected filtroPorFechaAsignacionJsonb(
    query: SelectQueryBuilder<E | any>,
    campoJsonb: string,
    campo: string,
    subCampo: string, // donde campo -> 'usuario' ->> 'fechaAsignacion'
    fechaIniDerivadoPor: string,
    alias: string,
    parametro: 'igual' | 'mayorIgual' | 'mayorQue' | 'menorIgual' | 'menorQue'
  ): SelectQueryBuilder<E> {
    const comparisonOperatorMap = {
      igual: '=',
      mayorIgual: '>=',
      mayorQue: '>',
      menorIgual: '<=',
      menorQue: '<',
    }
    const fecha = dayjs(fechaIniDerivadoPor).format('YYYY-MM-DD')

    const comparisonOperator = comparisonOperatorMap[parametro] || '='

    return query.andWhere(
      new Brackets((qb) => {
        qb.orWhere(
          `EXISTS (
            SELECT 1 FROM jsonb_array_elements(${campoJsonb}) AS valorFiltro
            WHERE DATE(valorFiltro->'${campo}'->>'${subCampo}') ${comparisonOperator} :${alias}
          )`,
          {
            [alias]: fecha,
          }
        )
      })
    )
  }

  protected filtroPorFechaEnCampo({
    query,
    ruta,
    fechaComparacion,
    alias,
    operador,
  }: {
    query: SelectQueryBuilder<any>
    ruta: string
    fechaComparacion: string
    alias: string
    operador: 'igual' | 'mayorIgual' | 'mayorQue' | 'menorIgual' | 'menorQue'
  }): SelectQueryBuilder<any> {
    const operadoresComparacion = {
      igual: '=',
      mayorIgual: '>=',
      mayorQue: '>',
      menorIgual: '<=',
      menorQue: '<',
    }

    const fechaFormateada = dayjs(fechaComparacion).format('YYYY-MM-DD')
    const operadorComparacion = operadoresComparacion[operador] || '='

    return query.andWhere(`DATE(${ruta}) ${operadorComparacion} :${alias}`, {
      [alias]: fechaFormateada,
    })
  }

  runTransaction<E>(op: (entityManager: EntityManager) => Promise<E>) {
    return this.dataSource.transaction<E>(op)
  }
}
