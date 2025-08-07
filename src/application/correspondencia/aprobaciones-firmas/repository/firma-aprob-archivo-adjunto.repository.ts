import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { FirmaAprobArchivoAdjunto } from '../entity'
import { BaseRepository } from '../../../../common/base'
import { ArchivoAdjunto } from '../../documentos/entity'
import { EstadoFirmaAprobDocumento } from '../constant'

@Injectable()
export class FirmaAprobArchivoAdjuntoRepository extends BaseRepository<FirmaAprobArchivoAdjunto> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, FirmaAprobArchivoAdjunto)
  }

  async crear(
    datos: Partial<FirmaAprobArchivoAdjunto>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new FirmaAprobArchivoAdjunto({
      ...datos,
      usuarioCreacion: usuarioAuditoria,
    })
    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async actualizarPorId(
    id: string,
    datos: Partial<FirmaAprobArchivoAdjunto>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const update = new FirmaAprobArchivoAdjunto({
      ...datos,
      usuarioModificacion: usuarioAuditoria,
    })
    return await this.dbActualizarRegistro({ id }, update, transaction)
  }

  async buscarParticipacionFirma(
    idDocumento: string,
    idUsuario: string,
    transaction?: EntityManager
  ) {
    return await this.dbObtenerRepo(transaction)
      .createQueryBuilder('firmaAdjunto')
      .innerJoinAndSelect('firmaAdjunto.participanteDoc', 'participante')
      .where('participante.idDocumento = :idDocumento', { idDocumento })
      .andWhere('participante.idUsuario = :idUsuario', { idUsuario })
      .getOne()
  }

  // #region Aprobaciones
  /**
   * Obtiene todos los archivos adjuntos de un documento específico junto con su estado de aprobación.
   * @param {string} idDocumento - El identificador único del documento del cual se obtendrán los archivos adjuntos.
   * @param {string} idUsuario - El identificador único del usuario que está actualmente autenticado.
   * @param {EntityManager} [transaction] - Una instancia opcional de EntityManager para manejar transacciones.
   * @returns {Promise<Array>} - Una promesa que se resuelve en una lista de archivos adjuntos y sus estados de aprobación.
   */
  async buscaArchivosConEstadoAprobacionPorIdDocumento(
    idDocumento: string,
    idUsuario: string,
    transaction?: EntityManager
  ) {
    const repo = (transaction || this.dataSource).getRepository(ArchivoAdjunto)

    const query = repo
      .createQueryBuilder('archivoAdjunto')
      .leftJoin('archivoAdjunto.firmaAprobList', 'firmaAprobArchivoAdjunto')
      .leftJoin('firmaAprobArchivoAdjunto.participanteDoc', 'participante')
      .select([
        'archivoAdjunto.id as "id"',
        'archivoAdjunto.nombreFisico as "nombreFisico"',
        'archivoAdjunto.nombreOriginal as "nombreOriginal"',
        'archivoAdjunto.hashArchivo as "hashArchivo"',
        'firmaAprobArchivoAdjunto.estado as "estadoAprobacion"',
      ])
      .where('archivoAdjunto.idDocumento = :idDocumento', { idDocumento })
      .andWhere('participante.idUsuario = :idUsuario', { idUsuario })

    return await query.getRawMany()
  }

  /**
   * Obtiene todos los archivos adjuntos de un documento a partir del idDocumento(Callback)
   */
  async cantidadAdjuntosPendientesDeFirmaAprobacionPorIdDocumento(
    idDocumento: string,
    transaction?: EntityManager
  ) {
    const repo = (transaction || this.dataSource).getRepository(ArchivoAdjunto)

    const query = repo
      .createQueryBuilder('archivoAdjunto')
      .innerJoin('archivoAdjunto.firmaAprobList', 'firmaAprobArchivoAdjunto')
      .select('COUNT(firmaAprobArchivoAdjunto.estado)', 'cantidadPendientes')
      .where('archivoAdjunto.idDocumento = :idDocumento', { idDocumento })
      .andWhere('firmaAprobArchivoAdjunto.estado = :estadoAprobacion', {
        estadoAprobacion: EstadoFirmaAprobDocumento.PENDIENTE,
      })
    const result = await query.getRawOne()

    return result.cantidadPendientes > 0
  }
  // #endregion aprobaciones
}
