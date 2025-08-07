import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { DatoDocumento } from '../entity'
import { BaseRepository } from '../../../../common/base'

@Injectable()
export class DatoDocumentoRepository extends BaseRepository<DatoDocumento> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, DatoDocumento)
  }

  async crear(
    datos: Partial<DatoDocumento>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new DatoDocumento({
      ...datos,
      usuarioCreacion: usuarioAuditoria,
    })
    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async actualizar(
    id: string,
    datos: Partial<DatoDocumento>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new DatoDocumento({
      ...datos,
      usuarioModificacion: usuarioAuditoria,
    })
    return await this.dbActualizarRegistro({ id }, datosGuardar, transaction)
  }

  async buscarDatosPorIdDocumento(
    idDocumento: string,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(DatoDocumento)
      : this.dataSource.getRepository(DatoDocumento)

    const query = repo
      .createQueryBuilder('datoDocumento')
      .where('datoDocumento.idDocumento = :idDocumento', { idDocumento })
      .orderBy('datoDocumento.id', 'ASC')

    return await query.getMany()
  }
}
