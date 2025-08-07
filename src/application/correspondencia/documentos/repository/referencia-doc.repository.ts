import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { ReferenciaDoc } from '../entity'
import { BaseRepository } from '../../../../common/base'
import { EstadoReferenciaDoc } from '../constant'

@Injectable()
export class ReferenciaDocRepository extends BaseRepository<ReferenciaDoc> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, ReferenciaDoc)
  }

  async listarReferenciasDocumento(
    idDocumento: string,
    transaction?: EntityManager
  ) {
    const repo = this.dbObtenerRepo(transaction)
    const query = repo
      .createQueryBuilder('referenciaDoc')
      .innerJoinAndSelect('referenciaDoc.documento', 'documento')
      .innerJoinAndSelect(
        'referenciaDoc.documentoReferencia',
        'documentoReferencia'
      )
      .select([
        'referenciaDoc.id',
        'documento.id',
        'documento.resumen',
        'documentoReferencia.id',
        'documentoReferencia.resumen',
      ])
    query.where('referenciaDoc.idDocumento = :idDocumento', { idDocumento })

    return await query.getMany()
  }

  async eliminarReferenciaDoc(
    idDocumento: string,
    idDocReferencia: string,
    transaction?: EntityManager
  ) {
    const repo = this.dbObtenerRepo(transaction)
    return await repo.delete({
      idDocumento,
      idDocumentoReferencia: idDocReferencia,
    })
  }

  async crearReferenciaDoc(
    idDocumento: string,
    idDocReferencia: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const repo = this.dbObtenerRepo(transaction)
    const referenciaDoc = new ReferenciaDoc({
      idDocumento,
      idDocumentoReferencia: idDocReferencia,
      usuarioCreacion: usuarioAuditoria,
    })
    return await repo.save(referenciaDoc)
  }

  async referenciasDeMultiplesDocumentos(
    idDocumento: string,
    idsDocumentosReferenciados: string[],
    transaction?: EntityManager
  ) {
    const ds = transaction || this.dataSource

    const consulta = `
    SELECT
      documento.id,
      documento.resumen->'compCite'->>'cite' AS cite,
      documento.resumen->>'asunto' AS asunto
    FROM
      ${process.env.DB_SCHEMA_DOCUMENTOS}.referencias_doc AS referencias_doc
    INNER JOIN ${process.env.DB_SCHEMA_DOCUMENTOS}.documentos AS documento
      ON documento.id = referencias_doc.id_documento_referencia
      AND referencias_doc._estado = $1 AND referencias_doc.id_documento = $2
    WHERE
      referencias_doc.id_documento_referencia = ANY($3)
  `
    const result = await ds.query(consulta, [
      EstadoReferenciaDoc.ACTIVO,
      idDocumento,
      idsDocumentosReferenciados,
    ])
    return result
  }
}
