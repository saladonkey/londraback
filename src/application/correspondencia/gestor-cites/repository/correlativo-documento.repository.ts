import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { BaseRepository } from '../../../../common/base'
import { CorrelativoDocumento } from '../entity'
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity'

@Injectable()
export class CorrelativoDocumentoRepository extends BaseRepository<CorrelativoDocumento> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, CorrelativoDocumento)
  }

  async ultimoCorrelativo(
    siglaPlantilla: string,
    gestion: number,
    siglaOrganismo: string | undefined,
    siglaRegional: string | undefined,
    transaction?: EntityManager
  ) {
    const result = await this.dbObtenerRepo(transaction).manager.query(
      `select * from ${process.env.DB_SCHEMA_DOCUMENTOS}.obtener_correlativo($1, $2, $3, $4)`,
      [gestion, siglaPlantilla, siglaOrganismo, siglaRegional]
    )
    return result.pop()
  }

  async guardarCorrelativo(
    datos: {
      siglaPlantilla: string
      gestion: number
      siglaOrganismo: string | undefined
      correlativo: number
      siglaRegional: string | undefined
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<CorrelativoDocumento> =
      new CorrelativoDocumento({
        siglaPlantilla: datos.siglaPlantilla,
        gestion: datos.gestion,
        siglaOrganismo: datos.siglaOrganismo,
        siglaRegional: datos.siglaRegional,
        correlativo: datos.correlativo,
        usuarioCreacion: usuarioAuditoria,
      })

    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async actualizarCorrelativoPorId(
    id: string,
    nuevoCorrelativo: number,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    return await this.dbObtenerRepo(transaction)
      .createQueryBuilder()
      .update(CorrelativoDocumento)
      .set({
        correlativo: nuevoCorrelativo,
        usuarioModificacion: usuarioAuditoria,
      })
      .where('id = :id', { id })
      .execute()
  }
}
