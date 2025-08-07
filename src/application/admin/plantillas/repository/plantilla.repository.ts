import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { Plantilla } from '../entity'
import { BaseRepository } from '../../../../common/base'
import {
  ConfigPaginaJSON,
  EstadoComponente,
  EstadoComponentePlantilla,
  EstadoPlantilla,
} from '../constant'
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity'
import {
  GrupoParam,
  ParamTipoPlantilla,
  ParamValidezLegal,
} from '../../../../common/constants/parametro.enum'
import { FiltroPlantillasDto } from '../dto'
import {
  ID_PLANTILLA_DOCUMENTO_EXTERNO_DIGITAL,
  ID_PLANTILLA_DOCUMENTO_EXTERNO_PRESENCIAL,
} from '../../../../common/constants'

@Injectable()
export class PlantillaRepository extends BaseRepository<Plantilla> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, Plantilla)
  }

  async buscarPorSigla(
    datos: {
      sigla: string
      idExcluir?: string
    },
    transaction?: EntityManager
  ) {
    const query = this.dbObtenerRepo(transaction)
      .createQueryBuilder('plantilla')
      .select([
        'plantilla.id',
        'plantilla.estado',
        'plantilla.sigla',
        'plantilla.version',
      ])
      .where('plantilla.sigla = :sigla', {
        sigla: datos.sigla,
      })
      .orderBy('plantilla.version', 'DESC')

    if (datos.idExcluir) {
      query.andWhere('plantilla.id != :idPlantillaExcluir', {
        idPlantillaExcluir: datos.idExcluir,
      })
    }

    return await query.getMany()
  }

  async buscarPorNombre(
    datos: {
      nombre: string
      idExcluir?: string
    },
    transaction?: EntityManager
  ) {
    const query = this.dbObtenerRepo(transaction)
      .createQueryBuilder('plantilla')
      .select([
        'plantilla.id',
        'plantilla.estado',
        'plantilla.nombre',
        'plantilla.sigla',
        'plantilla.version',
      ])
      .where('plantilla.nombre = :nombre', {
        nombre: datos.nombre,
      })
      .orderBy('plantilla.version', 'DESC')

    if (datos.idExcluir) {
      query.andWhere('plantilla.id != :idPlantillaExcluir', {
        idPlantillaExcluir: datos.idExcluir,
      })
    }

    return await query.getMany()
  }

  async crear(
    datos: {
      tipo: ParamTipoPlantilla
      nombre: string
      sigla: string
      validezLegal: ParamValidezLegal
      multiplesPara: boolean
      version: number
      estado: EstadoPlantilla
      hashPlantilla: string
      configPagina: ConfigPaginaJSON | null
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<Plantilla> = new Plantilla({
      tipoPlantilla: datos.tipo,
      nombre: datos.nombre,
      sigla: datos.sigla,
      validezLegal: datos.validezLegal,
      multiplesPara: datos.multiplesPara,
      version: datos.version,
      estado: datos.estado,
      hashDatosPlantilla: datos.hashPlantilla,
      configPagina: datos.configPagina,
      usuarioCreacion: usuarioAuditoria,
    })
    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async listar(paginacionQueryDto: FiltroPlantillasDto) {
    const {
      limite,
      saltar,
      filtro,
      orden,
      sentido,
      estado,
      tiposPlantillas,
      excluirIdPlantillas,
      idsPlantillas,
      nombre,
      sigla,
      validez,
      multiple,
      busquedaExacta,
    } = paginacionQueryDto

    const query = this.dataSource
      .getRepository(Plantilla)
      .createQueryBuilder('plantilla')
      .leftJoinAndSelect(
        'plantilla.paramTipoPlantilla',
        'paramTipoPlantilla',
        'paramTipoPlantilla.grupo = :grupoTP',
        { grupoTP: GrupoParam.TIPO_PLANTILLA }
      )
      .leftJoinAndSelect(
        'plantilla.paramValidezLegal',
        'paramValidezLegal',
        'paramValidezLegal.grupo = :grupoVL',
        { grupoVL: GrupoParam.VALIDEZ_LEGAL }
      )
      .select([
        'plantilla.id',
        'plantilla.tipoPlantilla',
        'plantilla.nombre',
        'plantilla.sigla',
        'plantilla.version',
        'plantilla.validezLegal',
        'plantilla.multiplesPara',
        'plantilla.estado',
        'plantilla.fechaModificacion',
        'paramTipoPlantilla.codigo',
        'paramTipoPlantilla.nombre',
        'paramTipoPlantilla.grupo',
        'paramValidezLegal.codigo',
        'paramValidezLegal.nombre',
        'paramValidezLegal.grupo',
      ])
      .skip(saltar)
      .take(limite)

    switch (orden) {
      case 'tipo':
        query.addOrderBy('plantilla.tipoPlantilla', sentido)
        break
      case 'sigla':
        query.addOrderBy('plantilla.sigla', sentido)
        break
      case 'nombre':
        query.addOrderBy('plantilla.nombre', sentido)
        break
      case 'direccion':
        query.addOrderBy('plantilla.direccion', sentido)
        break
      case 'validezLegal':
        query.addOrderBy('plantilla.validezLegal', sentido)
        break
      case 'multiplesPara':
        query.addOrderBy('plantilla.multiplesPara', sentido)
        break
      case 'estado':
        query.addOrderBy('plantilla.estado', sentido)
        break
      default:
        query.orderBy('plantilla.fechaModificacion', 'DESC')
    }

    if (filtro) {
      query.andWhere('plantilla.tipoPlantilla = :filtro', { filtro })
    }

    if (nombre) {
      if (busquedaExacta) {
        query.andWhere('plantilla.nombre = :nombre', { nombre })
      } else {
        this.whereUnaccent(query, 'plantilla.nombre', `%${nombre}%`, 'nombre')
      }
    }

    if (sigla) {
      if (busquedaExacta) {
        query.andWhere('plantilla.sigla = :sigla', { sigla })
      } else {
        this.whereUnaccent(query, 'plantilla.sigla', `%${sigla}%`, 'sigla')
      }
    }

    if (validez) {
      query.andWhere('plantilla.validezLegal = :validez', { validez })
    }

    if (multiple) {
      //para VALORES de SI y NO (revisar si es correcto)
      query.andWhere('plantilla.multiplesPara = :multiple', {
        multiple: multiple === 'SI',
      })
    }

    if (estado) {
      query.andWhere('plantilla.estado = :estado', { estado })
    }

    if (tiposPlantillas) {
      query.andWhere('plantilla.tipoPlantilla IN (:...tiposPlantillas)', {
        tiposPlantillas,
      })
    }

    if (excluirIdPlantillas) {
      query.andWhere('plantilla.id NOT IN (:...excluirIdPlantillas)', {
        excluirIdPlantillas,
      })
    }

    if (idsPlantillas) {
      query.andWhere('plantilla.id IN (:...idsPlantillas)', {
        idsPlantillas,
      })
    }

    return await query.getManyAndCount()
  }

  async listarIds(paginacionQueryDto: FiltroPlantillasDto) {
    const { estado } = paginacionQueryDto

    const query = this.dataSource
      .getRepository(Plantilla)
      .createQueryBuilder('plantilla')
      .select(['plantilla.id'])

    if (estado) {
      query.andWhere('plantilla.estado = :estado', { estado })
    }

    return await query.getMany()
  }

  async listarPlantillasParaFuncionario(filtro?: string) {
    const query = this.dataSource
      .getRepository(Plantilla)
      .createQueryBuilder('plantilla')
      .leftJoinAndSelect(
        'plantilla.paramTipoPlantilla',
        'paramTipoPlantilla',
        'paramTipoPlantilla.grupo = :grupoTP',
        { grupoTP: GrupoParam.TIPO_PLANTILLA }
      )
      .leftJoinAndSelect(
        'plantilla.paramValidezLegal',
        'paramValidezLegal',
        'paramValidezLegal.grupo = :grupoVL',
        { grupoVL: GrupoParam.VALIDEZ_LEGAL }
      )
      .select([
        'plantilla.id',
        'plantilla.tipoPlantilla',
        'plantilla.nombre',
        'plantilla.sigla',
        'plantilla.version',
        'plantilla.validezLegal',
        'plantilla.multiplesPara',
        'plantilla.estado',
        'paramTipoPlantilla.codigo',
        'paramTipoPlantilla.nombre',
        'paramTipoPlantilla.grupo',
        'paramValidezLegal.codigo',
        'paramValidezLegal.nombre',
        'paramValidezLegal.grupo',
      ])
      .where('plantilla.estado = :estado', {
        estado: EstadoPlantilla.PUBLICADO,
      })
      .andWhere('plantilla.id NOT IN (:...excluirIdPlantillas)', {
        excluirIdPlantillas: [
          ID_PLANTILLA_DOCUMENTO_EXTERNO_DIGITAL,
          ID_PLANTILLA_DOCUMENTO_EXTERNO_PRESENCIAL,
        ],
      })
      .orderBy('plantilla.nombre', 'ASC')

    if (filtro) {
      query.andWhere('plantilla.tipoPlantilla = :filtro', { filtro })
    }

    return await query.getMany()
  }

  async buscarPorID(id: string, transaction?: EntityManager) {
    const repo = (transaction || this.dataSource).getRepository(Plantilla)

    const query = repo
      .createQueryBuilder('plantilla')
      .leftJoinAndSelect(
        'plantilla.componentePlantillaList',
        'componentePlantillaList',
        'componentePlantillaList.estado = :estado',
        { estado: EstadoComponentePlantilla.ACTIVO }
      )
      .leftJoinAndSelect(
        'componentePlantillaList.componente',
        'componente',
        'componente.estado = :estado',
        { estado: EstadoComponente.ACTIVO }
      )
      .leftJoinAndSelect(
        'componente.componentesEjsList',
        'componenteEjs',
        'componenteEjs.estado = :estado',
        { estado: EstadoComponente.ACTIVO }
      )
      .leftJoinAndSelect('plantilla.documentos', 'documentos')
      .select([
        'plantilla.id',
        'plantilla.tipoPlantilla',
        'plantilla.nombre',
        'plantilla.sigla',
        'plantilla.version',
        'plantilla.validezLegal',
        'plantilla.multiplesPara',
        'plantilla.estado',
        'plantilla.configPagina',
        'plantilla.hashDatosPlantilla',
        'componentePlantillaList.id',
        'componentePlantillaList.config',
        'componentePlantillaList.estado',
        'componentePlantillaList.posicion',
        'componentePlantillaList.idComponente',
        'componente.id',
        'componente.etiqueta',
        'componente.nombre',
        'componente.unico',
        'componente.configInicial',
        'componente.valorInicial',
        'componente.valorEjemplo',
        'componenteEjs.id',
        'componenteEjs.contenido',
        'componenteEjs.version',
        'documentos.id',
      ])
      .where('plantilla.id = :id', { id })
      .orderBy('componentePlantillaList.posicion', 'ASC')
      .addOrderBy('componenteEjs.version', 'DESC')

    return await query.getOne()
  }

  async actualizar(
    id: string,
    datos: {
      tipo: ParamTipoPlantilla
      nombre: string
      validezLegal: ParamValidezLegal
      multiplesPara: boolean
      sigla?: string
      hashPlantilla: string
      configPagina: ConfigPaginaJSON | null
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<Plantilla> = new Plantilla({
      tipoPlantilla: datos.tipo,
      nombre: datos.nombre,
      validezLegal: datos.validezLegal,
      multiplesPara: datos.multiplesPara,
      usuarioModificacion: usuarioAuditoria,
      hashDatosPlantilla: datos.hashPlantilla,
      configPagina: datos.configPagina,
      ...(datos.sigla && { sigla: datos.sigla }),
    })

    return await this.dbActualizarRegistro(
      { id: id },
      datosGuardar,
      transaction
    )
  }

  async modificarValidezLegal(
    id: string,
    validezLegal: ParamValidezLegal,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<Plantilla> = new Plantilla({
      validezLegal,
      usuarioModificacion: usuarioAuditoria,
    })

    return await this.dbActualizarRegistro(
      { id: id },
      datosGuardar,
      transaction
    )
  }

  async publicar(
    id: string,
    version: number,
    nuevoHash: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<Plantilla> = new Plantilla({
      estado: EstadoPlantilla.PUBLICADO,
      version,
      hashDatosPlantilla: nuevoHash,
      usuarioModificacion: usuarioAuditoria,
    })

    return await this.dbActualizarRegistro(
      { id: id },
      datosGuardar,
      transaction
    )
  }

  async despublicar(
    id: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<Plantilla> = new Plantilla({
      estado: EstadoPlantilla.DESPUBLICADO,
      usuarioModificacion: usuarioAuditoria,
    })

    return await this.dbActualizarRegistro(
      { id: id },
      datosGuardar,
      transaction
    )
  }

  async eliminar(id: string, transaction?: EntityManager) {
    return await this.dbEliminarRegistro(
      { id, estado: EstadoPlantilla.BORRADOR },
      transaction
    )
  }

  async calcularNuevaVersion(sigla: string) {
    const maximoValor = await this.dbObtenerRepo()
      .createQueryBuilder('plantilla')
      .select('MAX(plantilla.version)', 'maximo')
      .where('plantilla.sigla = :sigla', { sigla })
      .getRawOne()

    return maximoValor.maximo + 1
  }

  async obtenerTotalPlantillasPorEstado(
    estados: EstadoPlantilla[],
    idsExcluir: string[],
    transaction?: EntityManager
  ) {
    return await this.dbObtenerRepo(transaction)
      .createQueryBuilder('plantilla')
      .where('plantilla.estado IN (:...estados)', { estados })
      .andWhere('plantilla.id NOT IN (:...seeds)', {
        seeds: idsExcluir,
      })
      .getCount()
  }
}
