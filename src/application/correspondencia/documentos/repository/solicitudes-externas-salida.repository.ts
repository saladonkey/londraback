import { Injectable } from '@nestjs/common'
import { BaseRepository } from '../../../../common/base'
import {
  EstadoSolicitudesExternasSalida,
  SolicitudesExternasSalida,
  SolicitudesExternasSalidaEstado,
} from '../entity/solicitudes-externas-salida.entity'
import { DataSource, EntityManager } from 'typeorm'

@Injectable()
export class SolicitudesExternasSalidaRepository extends BaseRepository<SolicitudesExternasSalida> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, SolicitudesExternasSalida)
  }

  async crear(
    datos: Partial<SolicitudesExternasSalida>,
    usuarioAuditoria: string,
    transaccion: EntityManager
  ) {
    const datosGuardar = new SolicitudesExternasSalida({
      ...datos,
      usuarioCreacion: usuarioAuditoria,
    })
    return await this.dbCrearRegistro(datosGuardar, transaccion)
  }

  async actualizar(
    idSolicitud: string,
    datos: Partial<SolicitudesExternasSalida>,
    usuarioAuditoria: string,
    transaccion: EntityManager
  ) {
    const datosGuardar = {
      ...datos,
      usuarioModificacion: usuarioAuditoria,
    }
    await this.dbActualizarRegistro(
      { id: idSolicitud },
      datosGuardar,
      transaccion
    )
  }

  async buscarPorDocumento(idDocumento: string, transaction?: EntityManager) {
    const repo = transaction
      ? transaction.getRepository(SolicitudesExternasSalida)
      : this.dataSource.getRepository(SolicitudesExternasSalida)

    return await repo.findOne({
      where: { idDocumento },
    })
  }

  async buscarPorTransaccion(
    idTransaccion: string,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(SolicitudesExternasSalida)
      : this.dataSource.getRepository(SolicitudesExternasSalida)

    const query = repo
      .createQueryBuilder('solicitud')
      .andWhere('solicitud.datos @> :solicitudDatos', {
        solicitudDatos: `[{"datosEnvio": {"idTransaccion": "${idTransaccion}"}}]`,
      })
      .andWhere('solicitud.estado = :estado', {
        estado: EstadoSolicitudesExternasSalida.ACTIVO,
      })
    return await query.getOne()
  }

  async buscarDocumentoPorTransaccion(
    idTransaccion: string,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(SolicitudesExternasSalida)
      : this.dataSource.getRepository(SolicitudesExternasSalida)

    const query = repo
      .createQueryBuilder('solicitud')
      .innerJoinAndSelect('solicitud.documento', 'documento')
      .innerJoinAndSelect('documento.archivoGenerado', 'archivoGenerado')
      .leftJoinAndSelect('documento.archivoAdjuntoList', 'archivoAdjuntoList')
      .andWhere('solicitud.datos @> :solicitudDatos', {
        solicitudDatos: `[{"datosEnvio": {"idTransaccion": "${idTransaccion}"}}]`,
      })
      .andWhere('solicitud.estado = :estado', {
        estado: EstadoSolicitudesExternasSalida.ACTIVO,
      })
    return await query.getOne()
  }

  async actualizarPendientesGestor(
    idHojaRuta: string,
    idGestorSalida: string,
    estaConGestor: boolean,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(SolicitudesExternasSalida)
      : this.dataSource.getRepository(SolicitudesExternasSalida)

    return await repo.update(
      { idHojaRuta: idHojaRuta },
      { idGestorSalida, estaConGestor: estaConGestor }
    )
  }

  async obtenerTotalSolicitudesExternaSalida(
    idGestorSalida: string,
    estadoSolicitud: SolicitudesExternasSalidaEstado
  ) {
    return await this.dataSource
      .getRepository(SolicitudesExternasSalida)
      .count({
        where: { estadoSolicitud, idGestorSalida },
      })
  }

  async obtenerTotalSolicitudesPendientes(idGestorSalida: string) {
    return await this.dataSource
      .getRepository(SolicitudesExternasSalida)
      .count({
        where: {
          estadoSolicitud: SolicitudesExternasSalidaEstado.PENDIENTE,
          estaConGestor: true,
          idGestorSalida,
        },
      })
  }
}
