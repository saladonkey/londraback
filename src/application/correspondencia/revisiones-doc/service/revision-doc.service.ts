import { BaseService } from '../../../../common/base'
import { EntityManager } from 'typeorm'
import { Inject, Injectable } from '@nestjs/common'
import { RevisionDocRepository, RevisionRepository } from '../repository'
import { EstadoRevision } from '../contant'
import dayjs from 'dayjs'
import { Revision } from '../entity'

@Injectable()
export class RevisionDocService extends BaseService {
  constructor(
    @Inject(RevisionRepository)
    private revisionRepository: RevisionRepository,
    @Inject(RevisionDocRepository)
    private revisionDocRepository: RevisionDocRepository
  ) {
    super()
  }

  async crearRevision(
    datos: {
      ordenParticipacion: number
      nroCiclo: number
      idParticipanteDoc: string
      idRevisionDoc: string | undefined
      idDocumento: string | undefined
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const op = async (transaction: EntityManager) => {
      if (!datos.idRevisionDoc) {
        const revisionDoc = await this.revisionDocRepository.crearRevisionDoc(
          {
            cicloActual: 1,
            idDocumento: datos.idDocumento,
          },
          usuarioAuditoria,
          transaction
        )
        datos.idRevisionDoc = revisionDoc.id
      }

      const revision = await this.revisionRepository.crearRevision(
        {
          ordenParticipacion: datos.ordenParticipacion,
          nroCiclo: datos.nroCiclo,
          idParticipanteDoc: datos.idParticipanteDoc,
          idRevisionDoc: datos.idRevisionDoc,
        },
        usuarioAuditoria,
        transaction
      )

      return {
        idRevision: revision.id,
        idRevisionDoc: datos.idRevisionDoc,
      }
    }
    return transaction
      ? await op(transaction)
      : await this.revisionRepository.runTransaction(op)
  }

  async buscarRevisionDocPorIdDocumento(
    idDocumento: string,
    transaction?: EntityManager
  ) {
    return await this.revisionDocRepository.buscarRevisionDocPorIdDocumento(
      idDocumento,
      transaction
    )
  }

  async marcarVistoBueno(
    idRevision: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    return await this.revisionRepository.marcarVistoBueno(
      idRevision,
      {
        estado: EstadoRevision.APROBADO,
        fechaRevision: dayjs().toDate(),
      },
      usuarioAuditoria,
      transaction
    )
  }

  /**
   * Es necesario actualizar el estado de la revision y la fecha de revision para un documento masivo ya que debe reflejar el flujo del documento principal con el que se inicio el proceso
   * @param idRevision  id de la revision a actualizar
   * @param fechaAsignacion  fecha en la que se asigno la revision del documento principal
   * @param fechaRevision fecha en la que se reviso el documento principal
   * @param usuarioAuditoria
   * @param transaction
   * @returns
   */
  async marcarVistoBuenoFlujoDocMasivo(
    idRevision: string,
    fechaAsignacion: Date,
    fechaRevision: Date,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    return await this.revisionRepository.marcarVistoBuenoDocumentoMasivo(
      idRevision,
      {
        estado: EstadoRevision.APROBADO,
        fechaRevision: fechaRevision,
        fechaAsignacion: fechaAsignacion,
      },
      usuarioAuditoria,
      transaction
    )
  }

  async actualizarCicloRevisionDoc(
    nuevoCiclo: number,
    idRevisionDoc: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    return await this.revisionDocRepository.actualizarCicloRevisionDoc(
      nuevoCiclo,
      idRevisionDoc,
      usuarioAuditoria,
      transaction
    )
  }

  async obtenerRevisionesDocumento(
    idDocumento: string,
    cicloActual: number | undefined,
    transaction?: EntityManager
  ) {
    return await this.revisionRepository.listarRevisionesPorDocumento(
      idDocumento,
      cicloActual,
      transaction
    )
  }

  async registrarObservacion(
    idRevision: string,
    observacion: Record<string, string>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    return await this.revisionRepository.registrarObservacion(
      idRevision,
      observacion,
      usuarioAuditoria,
      transaction
    )
  }

  async listarRevisionesPorDocumento(
    idDocumento: string,
    cicloActual: number,
    transaction?: EntityManager
  ) {
    return await this.revisionRepository.listarRevisionesPorDocumento(
      idDocumento,
      cicloActual,
      transaction
    )
  }

  async actualizarRevision(
    idRevision: string,
    datos: Partial<Revision>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    return await this.revisionRepository.actualizarRevision(
      idRevision,
      datos,
      usuarioAuditoria,
      transaction
    )
  }

  async crearRevisionDocParticipante(
    datos: Partial<Revision>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    return await this.revisionRepository.crearRevision(
      datos,
      usuarioAuditoria,
      transaction
    )
  }
}
