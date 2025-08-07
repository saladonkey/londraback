import { Injectable } from '@nestjs/common'
import { BaseRepository } from '../../../../common/base'
import { PlantillaDocumento } from '../entity'
import { DataSource, EntityManager } from 'typeorm'

@Injectable()
export class PlantillaDocumentoRepository extends BaseRepository<PlantillaDocumento> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, PlantillaDocumento)
  }

  async crear(
    datos: Partial<PlantillaDocumento>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new PlantillaDocumento({
      ...datos,
      usuarioCreacion: usuarioAuditoria,
    })
    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async buscarPorVersionPlantilla(idPlantilla: string, version: number) {
    return await this.dbBuscarRegistro({ where: { idPlantilla, version } })
  }
}
