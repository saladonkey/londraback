import { Injectable } from '@nestjs/common'
import { BaseRepository } from '../../../../common/base'
import { DataSource, EntityManager } from 'typeorm'
import { Documento } from '../entity'
import { ConfigDocJSON } from '../constant'

@Injectable()
export class ConfigDocRepository extends BaseRepository<Documento> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, Documento)
  }

  async actualizarConfiguracion(
    id: string,
    config: Partial<ConfigDocJSON>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new Documento({
      config: { ...config },
      usuarioModificacion: usuarioAuditoria,
    })
    return await this.dbActualizarRegistro({ id }, datosGuardar, transaction)
  }
}
