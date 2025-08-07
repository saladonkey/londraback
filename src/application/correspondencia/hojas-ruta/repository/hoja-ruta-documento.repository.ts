import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { BaseRepository } from '../../../../common/base'
import { HojaRutaDocumento } from '../entity'
import { EstadoDocumento } from '../../documentos/constant'

@Injectable()
export class HojaRutaDocumentoRepository extends BaseRepository<HojaRutaDocumento> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, HojaRutaDocumento)
  }

  async crear(
    datos: Partial<HojaRutaDocumento>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new HojaRutaDocumento({
      ...datos,
      usuarioCreacion: usuarioAuditoria,
    })
    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async actualizarAsociacionDocumento(
    datos: {
      estado: string
      idDerivacion?: string
    },
    idHojaRuta: string,
    idDocumento: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosActualizar = {
      ...datos,
      usuarioModificacion: usuarioAuditoria,
    }

    return await this.dbActualizarRegistro(
      {
        idHojaRuta,
        idDocumento,
      },
      datosActualizar,
      transaction
    )
  }

  async buscarDocumentosHojaRuta(
    idHojaRuta: string,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(HojaRutaDocumento)
      : this.dataSource.getRepository(HojaRutaDocumento)

    const query = repo
      .createQueryBuilder('hojaRutaDocumento')
      .innerJoinAndSelect(
        'hojaRutaDocumento.documento',
        'documento',
        'documento.estado != :estadoDocEliminado',
        {
          estadoDocEliminado: EstadoDocumento.ELIMINADO,
        }
      )
      .innerJoinAndSelect('documento.plantillaDoc', 'plantillaDoc')
      .where('hojaRutaDocumento.idHojaRuta = :idHojaRuta', { idHojaRuta })

    return await query.getMany()
  }

  async actualizarDocumentoHojaRuta(
    datos: Partial<HojaRutaDocumento>,
    idDocumento: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosActualizar = {
      ...datos,
      usuarioModificacion: usuarioAuditoria,
    }

    return await this.dbActualizarRegistro(
      {
        idDocumento,
      },
      datosActualizar,
      transaction
    )
  }
}
