import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { BaseRepository } from '../../../../common/base'
import { RevisionDoc } from '../entity'
import { EstadoRevisionDoc } from '../contant'

@Injectable()
export class RevisionDocRepository extends BaseRepository<RevisionDoc> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, RevisionDoc)
  }

  async crearRevisionDoc(
    datos: Partial<RevisionDoc>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new RevisionDoc({
      ...datos,
      usuarioCreacion: usuarioAuditoria,
    })
    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async actualizarCicloRevisionDoc(
    nuevoCiclo: number,
    idRevisionDoc: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosActualizar = new RevisionDoc({
      cicloActual: nuevoCiclo,
      usuarioModificacion: usuarioAuditoria,
    })

    return await this.dbActualizarRegistro(
      {
        id: idRevisionDoc,
      },
      datosActualizar,
      transaction
    )
  }

  async buscarRevisionDocPorIdDocumento(
    idDocumento: string,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(RevisionDoc)
      : this.dataSource.getRepository(RevisionDoc)

    const query = repo
      .createQueryBuilder('revisionDoc')
      .select([
        'revisionDoc.id',
        'revisionDoc.cicloActual',
        'revisionDoc.idDocumento',
      ])
      .where('revisionDoc.idDocumento = :idDocumento', { idDocumento })
      .andWhere('revisionDoc.estado = :estado', {
        estado: EstadoRevisionDoc.ACTIVO,
      })
      .getOne()

    return await query
  }
}
