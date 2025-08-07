import { Injectable } from '@nestjs/common'
import { BaseRepository } from '../../../../common/base'
import { DataSource, EntityManager } from 'typeorm'
import { SolicitudesExternasEntrada } from '../entity'

@Injectable()
export class SolicitudesExternasEntradaRepository extends BaseRepository<SolicitudesExternasEntrada> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, SolicitudesExternasEntrada)
  }

  async crear(
    datos: Partial<SolicitudesExternasEntrada>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new SolicitudesExternasEntrada({
      ...datos,
      usuarioCreacion: usuarioAuditoria,
    })
    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async actualizar(
    id: string,
    datos: Partial<SolicitudesExternasEntrada>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new SolicitudesExternasEntrada({
      ...datos,
      usuarioModificacion: usuarioAuditoria,
    })
    return await this.dbActualizarRegistro({ id }, datosGuardar, transaction)
  }

  async buscarPorTransaccion(idTransaccion: string) {
    const repo = this.dbObtenerRepo()
    const query = repo
      .createQueryBuilder('solicutudExternaEntrada')
      .select([
        'solicutudExternaEntrada.id',
        'solicutudExternaEntrada.idTransaccion',
        'solicutudExternaEntrada.origenEntrada',
        'solicutudExternaEntrada.datosRespuesta',
      ])
    query.andWhere(`solicutudExternaEntrada.idTransaccion = :idTransaccion`, {
      idTransaccion,
    })
    return await query.getOne()
  }

  async buscarPorHojaRuta(idHojaRuta: string) {
    const repo = this.dbObtenerRepo()
    const query = repo
      .createQueryBuilder('solicutudExternaEntrada')
      .select([
        'solicutudExternaEntrada.id',
        'solicutudExternaEntrada.idHojaRuta',
        'solicutudExternaEntrada.idTransaccion',
        'solicutudExternaEntrada.descargasPendientes',
      ])
    query.andWhere(`solicutudExternaEntrada.idHojaRuta = :idHojaRuta`, {
      idHojaRuta,
    })
    return await query.getOne()
  }

  async buscarPorDocumento(citeDocumento: string) {
    const repo = this.dbObtenerRepo()
    const query = repo
      .createQueryBuilder('solicutudExternaEntrada')
      .select([
        'solicutudExternaEntrada.id',
        'solicutudExternaEntrada.datosRecibidos',
        'solicutudExternaEntrada.datosRespuesta',
      ])
    query.andWhere(
      `solicutudExternaEntrada.datosRecibidos -> 'documentoPrincipal' ->> 'cite' = :citeDocumento`,
      { citeDocumento }
    )
    return await query.getOne()
  }
}
