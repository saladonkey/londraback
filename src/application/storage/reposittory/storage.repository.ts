import { Injectable } from '@nestjs/common'
import { EstadoDocumento } from '../../correspondencia/documentos/constant'
import {
  Documento,
  PlantillaDocumento,
} from '../../correspondencia/documentos/entity'
import { BaseRepository } from '../../../common/base'
import { DataSource } from 'typeorm'

@Injectable()
export class StorageRepository extends BaseRepository<Documento> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, Documento)
  }

  async buscarVersionPlantillaPorIdDocumento(idDocumento: string) {
    const query = this.dataSource
      .getRepository(Documento)
      .createQueryBuilder('documento')
      .innerJoinAndSelect('documento.plantillaDoc', 'plantillaDoc')
      .select([
        'documento.id',
        'plantillaDoc.id',
        'plantillaDoc.datosPlantilla',
      ])
      .where('documento.id = :idDocumento', {
        idDocumento,
      })

      .andWhere('documento.estado IN (:...estadoDocumento)', {
        estadoDocumento: [
          EstadoDocumento.ASOCIACION_RECHAZADA,
          EstadoDocumento.OBSERVADO,
          EstadoDocumento.BORRADOR,
        ],
      })

    return await query.getOne()
  }

  async buscarUltimaVersionPlantilla(idPlantilla: string) {
    const query = this.dataSource
      .getRepository(PlantillaDocumento)
      .createQueryBuilder('plantillaDocumento')
      .select([
        'plantillaDocumento.id',
        'plantillaDocumento.datosPlantilla',
        'plantillaDocumento.version',
      ])
      .where('plantillaDocumento.idPlantilla = :idPlantilla', {
        idPlantilla,
      })
      .orderBy('plantillaDocumento.version', 'DESC')
      .limit(1)

    return await query.getOne()
  }
}
