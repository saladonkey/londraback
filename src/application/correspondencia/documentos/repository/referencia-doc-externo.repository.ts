import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { ReferenciaDocExterno } from '../entity'
import { BaseRepository } from '../../../../common/base'
import { SistemasExternosEnum } from '../../../../common/constants'

@Injectable()
export class ReferenciaDocExternoRepository extends BaseRepository<ReferenciaDocExterno> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, ReferenciaDocExterno)
  }

  async listarReferenciasDocumento(
    idDocumento: string,
    transaction?: EntityManager
  ) {
    const query = this.dbObtenerRepo(transaction)
      .createQueryBuilder('referenciaDocExterno')
      .select([
        'referenciaDocExterno.id',
        'referenciaDocExterno.idDocumento',
        'referenciaDocExterno.idDocumentoExterno',
        'referenciaDocExterno.fechaDocumentoExterno',
        'referenciaDocExterno.citeDocumentoExterno',
        'referenciaDocExterno.asuntoDocumentoExterno',
        'referenciaDocExterno.sistema',
      ])
    query.where('referenciaDocExterno.idDocumento = :idDocumento', {
      idDocumento,
    })

    return await query.getMany()
  }

  async eliminarReferenciaDoc(
    idDocumento: string,
    idDocumentoExterno: string,
    transaction?: EntityManager
  ) {
    const repo = this.dbObtenerRepo(transaction)
    return await repo.delete({
      idDocumento,
      idDocumentoExterno: idDocumentoExterno,
    })
  }

  async crearReferencia(
    idDocumento: string,
    datosDocExterno: {
      id: string
      cite: string
      fecha: Date
      asunto: string
      sistema: SistemasExternosEnum
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new ReferenciaDocExterno({
      idDocumento,
      idDocumentoExterno: datosDocExterno.id,
      citeDocumentoExterno: datosDocExterno.cite,
      fechaDocumentoExterno: datosDocExterno.fecha,
      asuntoDocumentoExterno: datosDocExterno.asunto,
      sistema: datosDocExterno.sistema,
      usuarioCreacion: usuarioAuditoria,
    })
    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async getDatosDocExterno(
    opciones: {
      idDocumentoExterno: string
      sistema: string
    },
    transaction?: EntityManager
  ) {
    const query = this.dbObtenerRepo(transaction)
      .createQueryBuilder('referenciaDocExterno')
      .select([
        'referenciaDocExterno.id',
        'referenciaDocExterno.idDocumento',
        'referenciaDocExterno.idDocumentoExterno',
        'referenciaDocExterno.fechaDocumentoExterno',
        'referenciaDocExterno.citeDocumentoExterno',
        'referenciaDocExterno.asuntoDocumentoExterno',
        'referenciaDocExterno.sistema',
      ])
    query.where(
      'referenciaDocExterno.idDocumentoExterno = :idDocumentoExterno',
      { idDocumentoExterno: opciones.idDocumentoExterno }
    )
    query.andWhere('referenciaDocExterno.sistema = :sistema', {
      sistema: opciones.sistema,
    })

    return await query.getOne()
  }
}
