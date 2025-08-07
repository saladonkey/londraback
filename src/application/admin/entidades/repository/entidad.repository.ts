import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { Entidad } from '../entity'
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity'
import { BaseRepository } from '../../../../common/base'
import { TipoInstancia } from '../constant'
import { ENTIDAD_CERO } from '../../../../common/constants'
import { EntidadContactosDto } from '../dto/editar-entidad-contactos.dto'

@Injectable()
export class EntidadRepository extends BaseRepository<Entidad> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, Entidad)
  }

  async crearActualizarEntidadPrincipal(
    datos: {
      idEntidadGobBo: string
      nombre: string
      sigla: string
      tipoInstancia: TipoInstancia
      logo?: string
      colorTema?: string
      contactos: EntidadContactosDto | null
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<Entidad> = new Entidad({
      idEntidadGobBo: datos.idEntidadGobBo,
      nombre: datos.nombre,
      sigla: datos.sigla,
      tipoInstancia: datos.tipoInstancia,
      usuarioCreacion: usuarioAuditoria,
      completado: true,
      logo: datos.logo,
      colorTema: datos.colorTema,
      contactos: datos.contactos,
    })
    return await this.dbActualizarRegistro(
      { id: ENTIDAD_CERO },
      datosGuardar,
      transaction
    )
  }

  async crearCrearEntidadSecundaria(
    datos: {
      idEntidadGobBo: string
      nombre: string
      sigla: string
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<Entidad> = new Entidad({
      idEntidadGobBo: datos.idEntidadGobBo,
      nombre: datos.nombre,
      sigla: datos.sigla,
      usuarioCreacion: usuarioAuditoria,
      completado: true,
    })
    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async actualizar(
    id: string,
    datos: {
      tipoInstancia: string
      logo?: string
    },
    usuarioAuditoria: string,
    transaccion?: EntityManager
  ) {
    const entidad: QueryDeepPartialEntity<Entidad> = new Entidad({
      ...datos,
      usuarioModificacion: usuarioAuditoria,
    })

    return await this.dbActualizarRegistro({ id }, entidad, transaccion)
  }

  async actualizarContactos(
    id: string,
    contactos: EntidadContactosDto | null,
    usuarioAuditoria: string,
    transaccion?: EntityManager
  ) {
    const entidad: QueryDeepPartialEntity<Entidad> = new Entidad({
      contactos,
      usuarioModificacion: usuarioAuditoria,
    })

    return await this.dbActualizarRegistro({ id }, entidad, transaccion)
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
        'entidad.idEntidadGobBo',
        'entidad.logo',
        'entidad.colorTema',
        'entidad.tipoInstancia',
        'entidad.completado',
        'entidad.contactos',
      ])
      .where('entidad.id = :id', { id: ENTIDAD_CERO })
      .getOne()
  }

  async buscarPorId(id: string, transaction?: EntityManager) {
    const repo = transaction
      ? transaction.getRepository(Entidad)
      : this.dataSource.getRepository(Entidad)

    return await repo
      .createQueryBuilder('entidad')
      .select(['entidad.id', 'entidad.nombre'])
      .where('entidad.id = :id', { id })
      .getOne()
  }

  async buscarPorIdGobBo(idEntidadGobBo: string, transaction?: EntityManager) {
    const repo = transaction
      ? transaction.getRepository(Entidad)
      : this.dataSource.getRepository(Entidad)

    return await repo
      .createQueryBuilder('entidad')
      .select([
        'entidad.id', //
        'entidad.nombre',
        'entidad.idEntidadGobBo',
      ])
      .where('entidad.idEntidadGobBo = :idEntidadGobBo', { idEntidadGobBo })
      .getOne()
  }
}
