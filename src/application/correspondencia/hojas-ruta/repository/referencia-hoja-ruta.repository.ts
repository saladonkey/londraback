import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { BaseRepository } from '../../../../common/base'
import { ReferenciaHojaRuta } from '../entity'
import { EstadoReferenciaHojaRuta } from '../constant'

@Injectable()
export class ReferenciaHojaRutaRepository extends BaseRepository<ReferenciaHojaRuta> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, ReferenciaHojaRuta)
  }

  async crear(
    datos: Partial<ReferenciaHojaRuta>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new ReferenciaHojaRuta({
      ...datos,
      usuarioCreacion: usuarioAuditoria,
    })
    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async listarReferenciasHojaRuta(
    idHojaRuta: string,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(ReferenciaHojaRuta)
      : this.dataSource.getRepository(ReferenciaHojaRuta)

    const query = repo
      .createQueryBuilder('referenciaHojaRuta')
      .leftJoinAndSelect(
        'referenciaHojaRuta.hojaRutaReferencia',
        'hojaRutaReferencia'
      )
      .leftJoinAndSelect('hojaRutaReferencia.cite', 'citeReferenciaHR')
      .select([
        'referenciaHojaRuta.id',
        'referenciaHojaRuta.idHojaRuta',
        'referenciaHojaRuta.idHojaRutaReferencia',
        'hojaRutaReferencia.id',
        'hojaRutaReferencia.asunto',
        'citeReferenciaHR.id',
        'citeReferenciaHR.cite',
      ])
      .where('referenciaHojaRuta.idHojaRuta = :idHojaRuta', { idHojaRuta })
      .andWhere('referenciaHojaRuta.estado = :estado', {
        estado: EstadoReferenciaHojaRuta.ACTIVO,
      })

    return await query.getMany()
  }
}
