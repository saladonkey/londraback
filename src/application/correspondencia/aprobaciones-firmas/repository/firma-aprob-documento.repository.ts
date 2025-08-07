import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { BaseRepository } from '../../../../common/base'
import { FirmaAprobDocumento } from '../entity'
import {
  ParamTipoParticipacionDoc,
  ParamValidezLegal,
} from '../../../../common/constants/parametro.enum'
import { ArchivoGenerado } from '../../documentos/entity'
import { EstadoDocumento } from '../../documentos/constant'

@Injectable()
export class FirmaAprobDocumentoRepository extends BaseRepository<FirmaAprobDocumento> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, FirmaAprobDocumento)
  }

  async crear(
    datos: Partial<FirmaAprobDocumento>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new FirmaAprobDocumento({
      ...datos,
      usuarioCreacion: usuarioAuditoria,
    })

    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async buscarFirmaPorIdParticipante(
    idParticipanteDoc: string,
    validezLegal: ParamValidezLegal,
    transaction?: EntityManager
  ) {
    return await this.dbObtenerRepo(transaction)
      .createQueryBuilder('firmaAprobacion')
      .where('firmaAprobacion.idParticipanteDoc = :idParticipanteDoc', {
        idParticipanteDoc,
      })
      .andWhere('firmaAprobacion.validezLegal = :validezLegal', {
        validezLegal,
      })
      .getOne()
  }

  async actualizarPorId(
    id: string,
    datos: Partial<FirmaAprobDocumento>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const update = new FirmaAprobDocumento({
      ...datos,
      usuarioModificacion: usuarioAuditoria,
    })
    return await this.dbActualizarRegistro({ id }, update, transaction)
  }

  async buscarParticipacionFirma(
    idDocumento: string,
    idUsuario: string,
    // validezLegal: ParamValidezLegal,
    transaction?: EntityManager
  ) {
    return await this.dbObtenerRepo(transaction)
      .createQueryBuilder('firmaAprobacion')
      .innerJoinAndSelect('firmaAprobacion.participanteDoc', 'participante')
      .where('firmaAprobacion.idDocumento = :idDocumento', { idDocumento })
      // .andWhere('firmaAprobacion.validezLegal = :validezLegal', {
      //   validezLegal,
      // })
      .andWhere('participante.idUsuario = :idUsuario', { idUsuario })
      .getOne()
  }

  async listarAprobacionesPorDocumento(
    idDocumento: string,
    transaction?: EntityManager
  ) {
    return await this.dbObtenerRepo(transaction)
      .createQueryBuilder('firmaAprobacion')
      .innerJoinAndSelect('firmaAprobacion.participanteDoc', 'participante')
      .leftJoinAndSelect('participante.cargo', 'cargo')
      .leftJoinAndSelect('participante.usuario', 'usuario')
      .leftJoinAndSelect('usuario.persona', 'persona')
      .select([
        'firmaAprobacion.id',
        'firmaAprobacion.estado',
        'firmaAprobacion.fechaFirmaAprobacion',
        'firmaAprobacion.validezLegal',
        'participante.id',
        'participante.tipoParticipacion',
        'participante.participanteInterino',
        'cargo.id',
        'cargo.nombre',
        'usuario.id',
        'persona.nombres',
        'persona.primerApellido',
        'persona.segundoApellido',
        'persona.genero',
        'persona.fotoPerfil',
      ])
      .where('firmaAprobacion.idDocumento = :idDocumento', { idDocumento })
      .getMany()
  }

  // #region Aprobaciones
  /**
   * Obtiene el archivo principal generado y su estado de aprobación en CD.
   * @param {string} idDocumento - El identificador único del documento para el cual se obtendrá el archivo.
   * @param {string} idUsuario - El identificador único del usuario que está actualmente autenticado.
   * @param {EntityManager} [transaction] - Una instancia opcional de EntityManager para manejar transacciones.
   * @returns {Promise<Object>} - Una promesa que se resuelve en un objeto que contiene los detalles del archivo y su estado de aprobación.
   */
  async buscaArchivoConEstadoAprobacionPorIdDocumento(
    idDocumento: string,
    idUsuario: string,
    transaction?: EntityManager
  ) {
    const repo = (transaction || this.dataSource).getRepository(ArchivoGenerado)

    const query = repo
      .createQueryBuilder('archivoGenerado')
      .innerJoin(
        'archivoGenerado.documento',
        'documento',
        'documento.estado != :estadoDocEliminado',
        {
          estadoDocEliminado: EstadoDocumento.ELIMINADO,
        }
      )
      .leftJoin('documento.firmaAprobList', 'firmaAprobList')
      .leftJoin('firmaAprobList.participanteDoc', 'participante')
      .select([
        'archivoGenerado.id as "id"',
        'archivoGenerado.nombreFisico as "nombreFisico"',
        `CONCAT(documento.resumen->'compCite'->>'cite', '.pdf') as "nombreOriginal"`,
        'archivoGenerado.hashArchivo as "hashArchivo"',
        'firmaAprobList.estado as "estadoAprobacion"',
        'documento.adjuntosAprobadosFirmados as "adjuntosAprobadosFirmados"',
      ])
      .where('archivoGenerado.idDocumento = :idDocumento', { idDocumento })
      .andWhere('firmaAprobList.idDocumento = :idDocumento', { idDocumento })
      .andWhere('participante.idUsuario = :idUsuario', { idUsuario })
      .andWhere('participante.tipoParticipacion <> :tipoPropietario', {
        tipoPropietario: ParamTipoParticipacionDoc.PROPIETARIO,
      })
      .andWhere('participante.tipoParticipacion <> :tipoAsociacion', {
        tipoAsociacion: ParamTipoParticipacionDoc.PARA_ASOCIACION,
      })

    return await query.getRawOne()
  }
  // #endregion aprobaciones
}
