import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import {
  ArchivoAdjunto,
  ArchivoGenerado,
  Documento,
} from '../../correspondencia/documentos/entity'
import {
  ParamTipoParticipacionDoc,
  ParamValidezLegal,
} from '../../../common/constants/parametro.enum'
import { FirmaAprobDocumento } from '../../correspondencia/aprobaciones-firmas/entity'
import { EstadoFirmaAprobDocumento } from '../../correspondencia/aprobaciones-firmas/constant'
import { FirmaAprobArchivoAdjunto } from '../../correspondencia/aprobaciones-firmas/entity'

@Injectable()
export class AprobacionDocumentoRepository {
  constructor(private dataSource: DataSource) {}

  // Interno/externo: Documento, Participante
  async buscarDocumentoPorIdDocumento(
    idDocumento: string,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(Documento)
      : this.dataSource.getRepository(Documento)

    const query = repo
      .createQueryBuilder('documento')
      .innerJoin('documento.cite', 'cite')
      .innerJoin(
        'documento.participantes',
        'participantes',
        'participantes.tipoParticipacion = :tipoParticipacion',
        {
          tipoParticipacion: ParamTipoParticipacionDoc.DE,
        }
      )
      .select([
        'documento.id as id',
        'documento.estado as estado',
        'cite.cite as cite',
        'participantes.idUsuario as "idUsuario"',
      ])
      .where('documento.id = :idDocumento', { idDocumento })

    return await query.getRawOne()
  }

  // Archivo generado
  async buscarArchivoGeneradoPorIdDocumento(
    idDocumento: string,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(ArchivoGenerado)
      : this.dataSource.getRepository(ArchivoGenerado)

    const query = repo
      .createQueryBuilder('archivoGenerado')
      .select(['archivoGenerado.id', 'archivoGenerado.nombreFisico'])
      .where('archivoGenerado.idDocumento = :idDocumento', { idDocumento })

    return await query.getOne()
  }

  // Archivo adjunto
  async buscarArchivoAdjuntoPorId(
    idArchivoAdjunto: string,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(ArchivoAdjunto)
      : this.dataSource.getRepository(ArchivoAdjunto)

    const query = repo
      .createQueryBuilder('archivoAdjunto')
      .select(['archivoAdjunto.nombreFisico'])
      .where('archivoAdjunto.id = :idArchivoAdjunto', { idArchivoAdjunto })

    return await query.getOne()
  }

  // Obtener múltiples documentos
  async buscarMultiplesDocumentosPorIds(
    ids: string[],
    estados: string[],
    idUsuario: string,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(Documento)
      : this.dataSource.getRepository(Documento)

    const query = repo
      .createQueryBuilder('documento')
      .innerJoin('documento.archivoGenerado', 'archivoGenerado')
      .innerJoin(
        'documento.participantes',
        'participantes',
        'participantes.idUsuario = :idUsuario AND participantes.tipoParticipacion != :tipoParticipacion',
        {
          idUsuario,
          tipoParticipacion: ParamTipoParticipacionDoc.PROPIETARIO,
        }
      )
      .innerJoin(
        'documento.firmaAprobList',
        'firmaAprobList',
        'firmaAprobList.idParticipanteDoc = participantes.id AND firmaAprobList.validezLegal = :validezLegal',
        {
          validezLegal: ParamValidezLegal.CIUDADANIA_DIGITAL,
        }
      )
      .select([
        'documento.id as id',
        'documento.idUsuarioPropietario as "idUsuarioPropietario"',
        'documento.tamanioArchivoGenerado as "tamanioArchivoGenerado"',
        'documento.tamanioArchivosAdjuntos as "tamanioArchivosAdjuntos"',
        'archivoGenerado.nombreFisico as "nombreFisico"',
        'participantes.idUsuario as "idUsuario"',
        'firmaAprobList.id as "idFirmaAprobacion"',
        'firmaAprobList.estado as "estadoFirmaAprobacion"',
      ])
      .where('documento.id IN(:...ids)', { ids })
      .andWhere('documento.estado IN(:...estados)', {
        estados,
      })

    return await query.getRawMany()
  }

  async buscarMultiplesAdjuntos(ids: string[], transaction?: EntityManager) {
    const repo = transaction
      ? transaction.getRepository(ArchivoAdjunto)
      : this.dataSource.getRepository(ArchivoAdjunto)

    const query = repo
      .createQueryBuilder('archivoAdjunto')
      .innerJoin('archivoAdjunto.firmaAprobList', 'firmaAproAdjunto')
      .select([
        'archivoAdjunto.nombreFisico as "nombreFisico", archivoAdjunto.tamanioArchivo as "tamanioArchivo", firmaAproAdjunto.id as "idFirmaAprobacion"',
      ])
      .where('archivoAdjunto.idDocumento IN(:...ids)', { ids })
      .andWhere('firmaAproAdjunto.estado = :estadoFirmaAprob', {
        estadoFirmaAprob: EstadoFirmaAprobDocumento.PENDIENTE,
      })

    return await query.getRawMany()
  }

  // Cantidad de adjuntos que faltan aprobar
  async obtenerCantidadAdjuntosPendientesAprobacion(
    idDocumento: string,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(ArchivoAdjunto)
      : this.dataSource.getRepository(ArchivoAdjunto)

    const query = repo
      .createQueryBuilder('archivoAdjunto')
      .leftJoin(
        'archivoAdjunto.firmaAprobList',
        'firmaAprobList',
        `firmaAprobList.estado = :estadoFirmaAprobList AND 
        firmaAprobList.validezLegal = :validezLegal 
        AND firmaAprobList.codigoSolicitudAprobacion IS NOT NULL
        AND firmaAprobList.fechaFirmaAprobacion IS NOT NULL`,
        {
          estadoFirmaAprobList: EstadoFirmaAprobDocumento.COMPLETADO,
          validezLegal: ParamValidezLegal.CIUDADANIA_DIGITAL,
        }
      )
      .where('archivoAdjunto.idDocumento = :idDocumento', { idDocumento })
      .andWhere('firmaAprobList.idArchivoAdjunto IS NULL')

    return await query.getCount()
  }

  // Solicitud de aprobación - FirmaAprobación(Archivo generado)
  async buscarSolicitudAprobacionGeneradoPorIdDocumentoYIdParticipante(
    idDocumento: string,
    idUsuario: string,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(FirmaAprobDocumento)
      : this.dataSource.getRepository(FirmaAprobDocumento)

    const query = repo
      .createQueryBuilder('firmaAprobDocumento')
      .innerJoin(
        'firmaAprobDocumento.participanteDoc',
        'participanteDoc',
        'participanteDoc.idUsuario = :idUsuario AND participanteDoc.idDocumento = :idDocumento',
        { idUsuario, idDocumento }
      )
      .select([
        'firmaAprobDocumento.id',
        'firmaAprobDocumento.estado',
        'firmaAprobDocumento.validezLegal',
      ])
      .where('firmaAprobDocumento.idDocumento = :idDocumento', { idDocumento })

    return await query.getOne()
  }

  // Solicitud de aprobación - FirmaAprobación(Archivo adjunto)
  async buscarSolicitudAprobacionAdjuntoPorIdArchivoAdjuntoYIdParticipante(
    idArchivoAdjunto: string,
    idUsuario: string,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(FirmaAprobArchivoAdjunto)
      : this.dataSource.getRepository(FirmaAprobArchivoAdjunto)

    const query = repo
      .createQueryBuilder('firmaAprobArchivoAdjunto')
      .innerJoin(
        'firmaAprobArchivoAdjunto.participanteDoc',
        'participanteDoc',
        'participanteDoc.idUsuario = :idUsuario AND firmaAprobArchivoAdjunto.idArchivoAdjunto = :idArchivoAdjunto',
        { idUsuario, idArchivoAdjunto }
      )
      .select([
        'firmaAprobArchivoAdjunto.id',
        'firmaAprobArchivoAdjunto.estado',
        'firmaAprobArchivoAdjunto.validezLegal',
      ])
      .where('firmaAprobArchivoAdjunto.idArchivoAdjunto = :idArchivoAdjunto', {
        idArchivoAdjunto,
      })

    return await query.getOne()
  }

  // Buscar documento por idArchivo (adjuntos)
  async buscarDocumentoPorIdArchivoAdjunto(
    idArchivo: string,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(Documento)
      : this.dataSource.getRepository(Documento)

    const query = repo
      .createQueryBuilder('documento')
      .innerJoin('documento.cite', 'cite')
      .innerJoin('documento.archivoAdjuntoList', 'archivoAdjuntoList')
      .innerJoin(
        'documento.participantes',
        'participantes',
        'participantes.tipoParticipacion = :tipoParticipacion',
        {
          tipoParticipacion: ParamTipoParticipacionDoc.PROPIETARIO,
        }
      )
      .select([
        'documento.id as id',
        'documento.estado as estado',
        'cite.cite as cite',
        'participantes.idUsuario as "idUsuario"',
        'archivoAdjuntoList.nombreFisico as "nombreFisico"',
      ])
      .where('archivoAdjuntoList.id = :idArchivo', { idArchivo })

    return await query.getRawOne()
  }

  // Insert, update

  async actualizarFirmaAprobacion(
    id: string,
    datos: Partial<FirmaAprobDocumento>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(FirmaAprobDocumento)
      : this.dataSource.getRepository(FirmaAprobDocumento)
    return await repo.update(
      {
        id,
      },
      {
        ...datos,
        usuarioModificacion: usuarioAuditoria,
      }
    )
  }

  async actualizarFirmaAprobacionAdjunto(
    id: string,
    datos: Partial<FirmaAprobArchivoAdjunto>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(FirmaAprobArchivoAdjunto)
      : this.dataSource.getRepository(FirmaAprobArchivoAdjunto)
    return await repo.update(
      {
        id,
      },
      {
        ...datos,
        usuarioModificacion: usuarioAuditoria,
      }
    )
  }

  runTransaction<E>(op: (entityManager: EntityManager) => Promise<E>) {
    return this.dataSource.transaction<E>(op)
  }
}
