import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import {
  Documento,
  ParticipanteDoc,
} from '../../correspondencia/documentos/entity'
import { BaseRepository } from '../../../common/base'
import { EstadoDocumento } from '../../correspondencia/documentos/constant'
import { UsuarioCargo } from '../../admin/cargos/entity'
import { CargoEstado, UsuarioCargoEstado } from '../../admin/cargos/constant'
import { ParamTipoCargo } from '../../../common/constants/parametro.enum'
import { DatosSolicitudDto } from '../dto'

@Injectable()
export class ApiExternoPlantillasRepository extends BaseRepository<Documento> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, Documento)
  }

  async buscarPorCite(cite: string, transaction?: EntityManager) {
    return await this.dbObtenerRepo(transaction)
      .createQueryBuilder('documento')
      .innerJoinAndSelect('documento.cite', 'cite')
      .select([
        'documento.id as id',
        "documento.resumen->>'asunto'as asunto",
        'cite.id as cite',
        'cite.fechaCreacion as fecha',
      ])
      .where('cite.cite = :cite', { cite })
      .andWhere('documento.estado IN (:...estados)', {
        estados: [
          EstadoDocumento.REVISADO,
          EstadoDocumento.FIRMADO,
          EstadoDocumento.ANULADO,
        ],
      })
      .getRawOne()
  }

  async obtenerDetallesDelDocumento(
    datosSolicitudDto: DatosSolicitudDto,
    transaction?: EntityManager
  ) {
    return await this.dbObtenerRepo(transaction)
      .createQueryBuilder('documento')
      .innerJoin('documento.cite', 'cite')
      .innerJoin('documento.archivoGenerado', 'archivoGenerado')
      .leftJoin('documento.firmaAprobList', 'firmasAprobaciones')
      .leftJoin('documento.archivoAdjuntoList', 'archivosAdjuntos')
      .leftJoin('documento.referencias', 'referencias')
      .select([
        'documento.id',
        'documento.resumen',
        'cite.cite',
        'archivoGenerado.nombreFisico',
        'archivoGenerado.hashArchivo',
        'firmasAprobaciones.idParticipanteDoc',
        'firmasAprobaciones.validezLegal',
        'firmasAprobaciones.fechaFirmaAprobacion',
        'firmasAprobaciones.estado',
        'archivosAdjuntos.nombreOriginal',
        'archivosAdjuntos.nombreFisico',
        'referencias.id',
        'referencias.idDocumentoReferencia',
      ])
      .where('cite.cite = :cite', { cite: datosSolicitudDto.cite })
      .andWhere('documento.estado IN (:...estados)', {
        estados: [
          EstadoDocumento.REVISADO,
          EstadoDocumento.FIRMADO,
          EstadoDocumento.ANULADO,
        ],
      })
      .getOne()
  }

  async obtenerDocumentoDelAdjunto(
    nombreFisicoAdjunto: string,
    transaction?: EntityManager
  ) {
    return await this.dbObtenerRepo(transaction)
      .createQueryBuilder('documento')
      .innerJoin(
        'documento.archivoAdjuntoList',
        'archivosAdjunto',
        'archivosAdjunto.nombreFisico = :nombreFisico',
        {
          nombreFisico: nombreFisicoAdjunto,
        }
      )
      .select(['documento.id', 'documento.resumen'])
      .andWhere('documento.estado IN (:...estados)', {
        estados: [
          EstadoDocumento.REVISADO,
          EstadoDocumento.FIRMADO,
          EstadoDocumento.ANULADO,
        ],
      })
      .getOne()
  }

  async obtenerReferencias(
    idDocumentos: string[],
    transaction?: EntityManager
  ) {
    return await this.dbObtenerRepo(transaction)
      .createQueryBuilder('documento')
      .innerJoin('documento.cite', 'cite')
      .select([
        'documento.id as id',
        "documento.resumen->>'asunto' as asunto",
        'cite.cite as cite',
        'cite.fechaCreacion as fecha',
      ])
      .where('documento.id IN (:...idDocumentos)', { idDocumentos })
      .andWhere('documento.estado IN (:...estados)', {
        estados: [
          EstadoDocumento.REVISADO,
          EstadoDocumento.FIRMADO,
          EstadoDocumento.ANULADO,
        ],
      })
      .getRawMany()
  }

  async obtenerFirmasAprobaciones(
    idParticipantes: string[],
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(ParticipanteDoc)
      : this.dataSource.getRepository(ParticipanteDoc)

    const query = repo
      .createQueryBuilder('participanteDoc')
      .innerJoin('participanteDoc.usuario', 'usuario')
      .innerJoin('usuario.persona', 'persona')
      .select(['participanteDoc.id as "idParticipanteDoc"'])
      .addSelect(
        "CONCAT_WS(' ', persona.primerApellido, persona.segundoApellido, persona.nombres)",
        'nombrePersona'
      )
      .where('participanteDoc.id IN (:...idParticipantes)', {
        idParticipantes,
      })

    return await query.getRawMany()
  }

  async verificarParticipacionEnDocumento(
    idDocumento: string,
    nroDocumento: string,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(ParticipanteDoc)
      : this.dataSource.getRepository(ParticipanteDoc)

    const query = repo
      .createQueryBuilder('participanteDoc')
      .innerJoin('participanteDoc.usuario', 'usuario')
      .select(['participanteDoc.id'])
      .where('participanteDoc.idDocumento = :idDocumento', {
        idDocumento,
      })
      .andWhere('usuario.usuario = :nroDocumento', {
        nroDocumento,
      })

    return await query.getOne()
  }

  async verificarCargoMAE(nroDocumento: string, transaction?: EntityManager) {
    const repo = transaction
      ? transaction.getRepository(UsuarioCargo)
      : this.dataSource.getRepository(UsuarioCargo)

    const query = repo
      .createQueryBuilder('usuarioCargo')
      .innerJoin(
        'usuarioCargo.cargo',
        'cargo',
        'cargo.estado = :estadoCargo AND cargo.tipo = :tipoCargo',
        {
          estadoCargo: CargoEstado.ACTIVO,
          tipoCargo: ParamTipoCargo.MAE,
        }
      )
      .innerJoin(
        'usuarioCargo.usuario',
        'usuario',
        'usuario.usuario = :nroDocumento',
        {
          nroDocumento,
        }
      )
      .select('usuarioCargo.id')
      .andWhere('usuarioCargo.estado IN (:...estadoUsuarioCargo) ', {
        estadoUsuarioCargo: [
          UsuarioCargoEstado.ACTIVO,
          UsuarioCargoEstado.AUSENTE,
        ],
      })
    return await query.getOne()
  }
}
