import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { BaseRepository } from '../../../../common/base'
import { CiteDocumento } from '../entity'
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity'
import { EstadoCiteDocumento } from '../constant'
import { Documento } from '../../documentos/entity'

@Injectable()
export class CiteDocumentoRepository extends BaseRepository<CiteDocumento> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, CiteDocumento)
  }

  async guardarCite(
    datos: {
      cite: string
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const cite: QueryDeepPartialEntity<CiteDocumento> = new CiteDocumento({
      cite: datos.cite,
      usuarioCreacion: usuarioAuditoria,
    })

    return await this.dbCrearRegistro(cite, transaction)
  }

  async actualizarEstado(
    id: string,
    estado: EstadoCiteDocumento,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosActualizar = new CiteDocumento({
      estado: estado,
      usuarioModificacion: usuarioAuditoria,
    })

    return await this.dbActualizarRegistro({ id }, datosActualizar, transaction)
  }

  async verificaSiTieneCite(idDocumento: string, transaction?: EntityManager) {
    return await (transaction || this.dataSource)
      .getRepository(Documento)
      .createQueryBuilder('documento')
      .select(['documento.id', 'documento.idCite'])
      .where('documento.idCite IS NOT NULL')
      .andWhere('documento.id = :idDocumento', { idDocumento })
      .getExists()
  }
}
