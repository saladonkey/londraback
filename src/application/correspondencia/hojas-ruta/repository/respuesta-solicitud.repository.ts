import { Injectable } from '@nestjs/common'
import { BaseRepository } from '../../../../common/base'
import { RespuestaSolicitud } from '../entity'
import { DataSource, EntityManager } from 'typeorm'
import { EstadoDocumentoRespuestaSolicitud } from '../../../componentes/respuesta-ciudadano/types'

@Injectable()
export class RespuestaSolicitudRepository extends BaseRepository<RespuestaSolicitud> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, RespuestaSolicitud)
  }

  async crear(
    datos: Partial<RespuestaSolicitud>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new RespuestaSolicitud({
      ...datos,
      usuarioCreacion: usuarioAuditoria,
    })
    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async obtenerRespuestaSolicitud(
    idHojaRuta: string,
    transaction?: EntityManager
  ) {
    const repo = this.dbObtenerRepo(transaction)

    const query = repo
      .createQueryBuilder('respuestaSolicitud')
      .innerJoinAndSelect(
        'respuestaSolicitud.documento',
        'documento',
        'documento.estado IN (:...estado)',
        { estado: EstadoDocumentoRespuestaSolicitud }
      )
      .innerJoinAndSelect('documento.archivoGenerado', 'archivoGenerado')
      .select([
        'respuestaSolicitud.id',
        'respuestaSolicitud.idHojaRuta',
        'respuestaSolicitud.fechaCreacion',
        'documento.id',
        'documento.resumen',
        'documento.codigoVerificacion',
        'archivoGenerado.id',
        'archivoGenerado.nombreFisico',
      ])
      .where('respuestaSolicitud.idHojaRuta = :idHojaRuta', { idHojaRuta })
      .orderBy('respuestaSolicitud.id', 'DESC')

    return await query.getMany()
  }
}
