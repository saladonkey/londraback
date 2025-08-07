import { BaseService } from '../../../../common/base'
import { Inject, PreconditionFailedException } from '@nestjs/common'
import {
  FirmaAprobArchivoAdjuntoRepository,
  FirmaAprobDocumentoRepository,
} from '../repository'
import { ParamValidezLegal } from '../../../../common/constants/parametro.enum'
import { EntityManager } from 'typeorm'
import { TipoArchivo } from '../../documentos/constant'
import { FirmaAprobArchivoAdjunto, FirmaAprobDocumento } from '../entity'

export class AprobacionFirmaService extends BaseService {
  constructor(
    @Inject(FirmaAprobDocumentoRepository)
    private firmaAprobDocumentoRepositorio: FirmaAprobDocumentoRepository,
    @Inject(FirmaAprobArchivoAdjuntoRepository)
    private firmaAprobArchivoAdjuntoRepositorio: FirmaAprobArchivoAdjuntoRepository
  ) {
    super()
  }

  runTransaction<E>(op: (entityManager: EntityManager) => Promise<E>) {
    return this.firmaAprobDocumentoRepositorio.runTransaction(op)
  }

  async crearAprobacionesFirma(
    idParticipanteDoc: string[],
    validezLegal: ParamValidezLegal,
    idDocumento: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const op = async (transaction: EntityManager) => {
      const participantesRepetidos = idParticipanteDoc.filter(
        (participante, index, self) =>
          index === self.findIndex((t) => t === participante)
      )

      if (participantesRepetidos.length !== idParticipanteDoc.length) {
        throw new PreconditionFailedException(
          'Existen participantes repetidos para firmar el documento.'
        )
      }

      for (const participante of idParticipanteDoc) {
        const participanteExiste =
          await this.firmaAprobDocumentoRepositorio.buscarFirmaPorIdParticipante(
            participante,
            validezLegal,
            transaction
          )

        if (participanteExiste) {
          continue
        }

        await this.firmaAprobDocumentoRepositorio.crear(
          {
            idDocumento: idDocumento,
            validezLegal: validezLegal,
            idParticipanteDoc: participante,
          },
          usuarioAuditoria,
          transaction
        )
      }

      return idDocumento
    }

    return transaction
      ? await op(transaction)
      : await this.firmaAprobDocumentoRepositorio.runTransaction(op)
  }

  async crearAprobacionesFirmaArchivosAdjuntos(
    idParticipantePropietarioDoc: string,
    validezLegal: ParamValidezLegal,
    idArchivosAdjuntos: string[],
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const op = async (transaction: EntityManager) => {
      for (const idArchivo of idArchivosAdjuntos) {
        await this.firmaAprobArchivoAdjuntoRepositorio.crear(
          {
            idArchivoAdjunto: idArchivo,
            validezLegal: validezLegal,
            idParticipanteDoc: idParticipantePropietarioDoc,
          },
          usuarioAuditoria,
          transaction
        )
      }

      return idArchivosAdjuntos
    }

    return transaction
      ? await op(transaction)
      : await this.firmaAprobDocumentoRepositorio.runTransaction(op)
  }

  async crearRegistroFirma(
    datos: FirmaAprobDocumento | FirmaAprobArchivoAdjunto,
    usuarioAuditoria: string,
    tipoArchivo: TipoArchivo,
    transaction: EntityManager
  ) {
    if (tipoArchivo === TipoArchivo.GENERADO) {
      return await this.firmaAprobDocumentoRepositorio.crear(
        datos as FirmaAprobDocumento,
        usuarioAuditoria,
        transaction
      )
    }
    return await this.firmaAprobArchivoAdjuntoRepositorio.crear(
      datos as FirmaAprobArchivoAdjunto,
      usuarioAuditoria,
      transaction
    )
  }

  async actualizarRegistroFirma(
    idFirmaAprobacion: string,
    datos: FirmaAprobDocumento | FirmaAprobArchivoAdjunto,
    usuarioAuditoria: string,
    tipoArchivo: TipoArchivo,
    transaction: EntityManager
  ) {
    if (tipoArchivo === TipoArchivo.GENERADO) {
      return await this.firmaAprobDocumentoRepositorio.actualizarPorId(
        idFirmaAprobacion,
        datos as FirmaAprobDocumento,
        usuarioAuditoria,
        transaction
      )
    }
    return await this.firmaAprobArchivoAdjuntoRepositorio.actualizarPorId(
      idFirmaAprobacion,
      datos as FirmaAprobArchivoAdjunto,
      usuarioAuditoria,
      transaction
    )
  }

  async buscarParticipacionFirma(
    idDocumento: string,
    idUsuario: string,
    tipoArchivo: TipoArchivo,
    transaction?: EntityManager
  ) {
    const repositorio =
      tipoArchivo === TipoArchivo.GENERADO
        ? this.firmaAprobDocumentoRepositorio
        : this.firmaAprobArchivoAdjuntoRepositorio
    return await repositorio.buscarParticipacionFirma(
      idDocumento,
      idUsuario,
      transaction
    )
  }

  async buscarFirmasPorIdDocumento(
    idDocumento: string,
    transaction?: EntityManager
  ) {
    return await this.firmaAprobDocumentoRepositorio.listarAprobacionesPorDocumento(
      idDocumento,
      transaction
    )
  }

  // #region Aprobaciones
  async buscaArchivoGeneradoConEstadoAprobacionPorIdDocumento(
    idDocumento: string,
    idUsuario: string,
    transaction?: EntityManager
  ) {
    return await this.firmaAprobDocumentoRepositorio.buscaArchivoConEstadoAprobacionPorIdDocumento(
      idDocumento,
      idUsuario,
      transaction
    )
  }
  async buscaArchivosAdjuntosConEstadoAprobacionPorIdDocumento(
    idDocumento: string,
    idUsuario: string,
    transaction?: EntityManager
  ) {
    return await this.firmaAprobArchivoAdjuntoRepositorio.buscaArchivosConEstadoAprobacionPorIdDocumento(
      idDocumento,
      idUsuario,
      transaction
    )
  }
  // #endregion Aprobaciones
}
