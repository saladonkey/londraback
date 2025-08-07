import { Injectable } from '@nestjs/common'
import { BaseRepository } from '../../../../common/base'
import { DataSource, DeepPartial, EntityManager, In } from 'typeorm'
import { EtiquetaParticipanteHR } from '../entity'

@Injectable()
export class EtiquetaParticipanteHRRepository extends BaseRepository<EtiquetaParticipanteHR> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, EtiquetaParticipanteHR)
  }

  async buscarEtiquetaHR(
    datos: {
      idEtiqueta: string
      idParticipanteHR: string
    },
    transaction?: EntityManager
  ) {
    return await this.dbObtenerRepo(transaction)
      .createQueryBuilder('etiquetaParticipanteHR')
      .innerJoinAndSelect('etiquetaParticipanteHR.etiqueta', 'etiqueta')
      .select([
        'etiquetaParticipanteHR.id',
        'etiquetaParticipanteHR.idEtiqueta',
        'etiquetaParticipanteHR.idParticipanteHR',
        'etiqueta.id',
        'etiqueta.idUsuario',
      ])
      .where('etiquetaParticipanteHR.idEtiqueta = :idEtiqueta', {
        idEtiqueta: datos.idEtiqueta,
      })
      .andWhere('etiquetaParticipanteHR.idParticipanteHR = :idParticipanteHR', {
        idParticipanteHR: datos.idParticipanteHR,
      })
      .getOne()
  }

  async etiquetar(
    datos: {
      idEtiqueta: string
      idParticipanteHR: string
    },
    usuarioAuditoria: string
  ) {
    const datosGuardar: DeepPartial<EtiquetaParticipanteHR> =
      new EtiquetaParticipanteHR({
        idParticipanteHR: datos.idParticipanteHR,
        idEtiqueta: datos.idEtiqueta,
        usuarioCreacion: usuarioAuditoria,
      })
    return await this.dbCrearRegistro(datosGuardar)
  }

  async eliminarPorEtiqueta(
    etiquetasId: string[],
    transaction?: EntityManager
  ) {
    return await this.dbEliminarRegistro(
      { idEtiqueta: In(etiquetasId) },
      transaction
    )
  }

  async eliminarPorEtiquetaParticipante(
    datos: {
      idEtiqueta: string
      idParticipanteHR: string
    },
    transaction?: EntityManager
  ) {
    return await this.dbEliminarRegistro(
      {
        idEtiqueta: datos.idEtiqueta,
        idParticipanteHR: datos.idParticipanteHR,
      },
      transaction
    )
  }
}
