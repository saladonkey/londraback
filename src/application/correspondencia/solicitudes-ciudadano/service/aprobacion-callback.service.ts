import { Inject, Injectable, PreconditionFailedException } from '@nestjs/common'
import { EntityManager } from 'typeorm'
import { BaseService } from '../../../../common/base'
import {
  DatosSolicitudAprobacion,
  NotificacionMultipleDto,
} from '../dto/aprobacion-callback.dto'
import { DocumentoRepository } from '../../documentos/repository'
import { EstadoFirmaAprobDocumento } from '../../aprobaciones-firmas/constant'
import { FirmaAprobDocumentoRepository } from '../../aprobaciones-firmas/repository'
import { EstadoDocumento, TipoArchivo } from '../../documentos/constant'
import { SolicitudCiudadanoService } from './solicitud-ciudadano.service'
import {
  ParamTipoParticipacionDoc,
  ParamValidezLegal,
} from '../../../../common/constants/parametro.enum'
import { FirmaAprobArchivoAdjuntoRepository } from '../../aprobaciones-firmas/repository'
import {
  ID_PLANTILLA_DOCUMENTO_EXTERNO_DIGITAL,
  STORAGE_NFS_PATH_DOCUMENTOS,
  STORAGE_NFS_PATH_ADJUNTOS,
} from '../../../../common/constants'
import { ArchivoGeneradoRepository } from '../../documentos/repository'
import { ArchivoAdjuntoRepository } from '../../documentos/repository'
import { getHash256FromPathAndNameFile } from '../../../../common/lib/hash-sum.module'
import { Documento } from '../../documentos/entity'

@Injectable()
export class AprobacionCallbackService extends BaseService {
  constructor(
    @Inject(DocumentoRepository)
    private documentoRepository: DocumentoRepository,
    private firmaAprobDocumentoRepository: FirmaAprobDocumentoRepository,
    private firmaAprobArchivoAdjuntoRepository: FirmaAprobArchivoAdjuntoRepository,
    private solicitudCiudadanoService: SolicitudCiudadanoService,
    private archivoGeneradoRepository: ArchivoGeneradoRepository,
    private archivoAdjuntoRepository: ArchivoAdjuntoRepository
  ) {
    super()
  }

  async procesarAprobacionMultiple(
    datos: NotificacionMultipleDto,
    usuarioAuditoria: string
  ) {
    const { aceptado, uuidSolicitud, documentos, nroDocumento } = datos

    if (String(aceptado) === 'true') {
      this.logger.auditInfo(
        'aprob_cd',
        `[APROBADO] Solicitud aceptada por el CIUDADANO`,
        { idTramite: uuidSolicitud, ciudadano: nroDocumento }
      )

      // VALIDACIONES

      for (const item of documentos) {
        const { introducido, uuidDocumento } = item
        if (String(introducido) === 'true') {
          const solicitudAprobacion =
            await this.obtenerSolicitudAprobacion(uuidDocumento)

          if (!solicitudAprobacion) {
            throw new PreconditionFailedException(
              `Solicitud de aprobación ${uuidDocumento} no existe`
            )
          }

          if (
            solicitudAprobacion.validezLegal !==
            ParamValidezLegal.CIUDADANIA_DIGITAL
          ) {
            throw new PreconditionFailedException(
              `El documento no corresponde no tiene validez de ciudadanía digital`
            )
          }

          if (solicitudAprobacion.tipoArchivo === TipoArchivo.GENERADO) {
            await this._procesarArchivoGenerado(
              solicitudAprobacion,
              usuarioAuditoria
            )
          }

          if (solicitudAprobacion.tipoArchivo === TipoArchivo.ADJUNTO) {
            await this._procesarArchivoAdjunto(
              solicitudAprobacion,
              usuarioAuditoria
            )
          }
        }
      }
    }

    if (String(aceptado) === 'false') {
      this.logger.auditInfo(
        'aprob_cd',
        `[RECHAZADO] Solicitud rechazada por el CIUDADANO`,
        { idTramite: uuidSolicitud, ciudadano: nroDocumento }
      )
    }

    return { procesado: true }
  }

  private async _procesarArchivoGenerado(
    solicitudAprobacion: DatosSolicitudAprobacion,
    usuarioAuditoria: string
  ) {
    const idDocumento = solicitudAprobacion.idDocumento

    // Buscar archivo generado
    const archivoGenerado =
      await this.archivoGeneradoRepository.buscarArchivoPorDocumento(
        idDocumento
      )
    if (!archivoGenerado) {
      throw new PreconditionFailedException(
        `No existe el archivo generado del documento ${idDocumento}`
      )
    }

    const hashArchivoGenerado = await getHash256FromPathAndNameFile(
      STORAGE_NFS_PATH_DOCUMENTOS,
      archivoGenerado.nombreFisico
    )

    // Es correspondencia externa(viene de ventanilla digital?)
    const plantilla =
      await this.documentoRepository.buscarPlantillaPorIdDocumento(idDocumento)

    if (!plantilla) {
      throw new PreconditionFailedException(
        'No se encontró la plantilla de este documento'
      )
    }
    const origenVentanillaDigital =
      plantilla.idPlantilla === ID_PLANTILLA_DOCUMENTO_EXTERNO_DIGITAL

    const op = async (transaction: EntityManager) => {
      // Actualizar solicitud de aprobación
      await this.firmaAprobDocumentoRepository.actualizarPorId(
        solicitudAprobacion.id,
        {
          estado: EstadoFirmaAprobDocumento.COMPLETADO,
          fechaFirmaAprobacion: new Date(),
        },
        usuarioAuditoria,
        transaction
      )

      // Actualizar hash del archivo generado
      await this.archivoGeneradoRepository.actualizarHashArchivo(
        archivoGenerado.id,
        hashArchivoGenerado,
        usuarioAuditoria,
        transaction
      )

      // Actualizar estado del documento si corresponde
      await this.actualizarEstadoDocumento(
        solicitudAprobacion.idDocumento,
        solicitudAprobacion.fechaModificacionDocumento,
        usuarioAuditoria,
        transaction
      )

      // Derivar la solicitud(HR)
      if (origenVentanillaDigital) {
        await this.solicitudCiudadanoService.derivarSolicitudCiudadano(
          idDocumento,
          transaction
        )
      }
    }
    await this.documentoRepository.runTransaction(op)
  }

  private async _procesarArchivoAdjunto(
    solicitudAprobacion: DatosSolicitudAprobacion,
    usuarioAuditoria: string
  ) {
    // Buscar archivo adjunto
    const archivoAdjunto =
      await this.archivoAdjuntoRepository.buscarArchivoAdjuntoPorIdFirmaAprobacion(
        solicitudAprobacion.id
      )

    if (!archivoAdjunto) {
      throw new PreconditionFailedException(
        `No existe el archivo adjunto de la solicitud de aprobación  ${solicitudAprobacion.id}`
      )
    }
    const hashArchivoAdjunto = await getHash256FromPathAndNameFile(
      STORAGE_NFS_PATH_ADJUNTOS,
      archivoAdjunto.nombreFisico
    )

    const op = async (transaction: EntityManager) => {
      // Actualizar solicitud de aprobación
      await this.firmaAprobArchivoAdjuntoRepository.actualizarPorId(
        solicitudAprobacion.id,
        {
          estado: EstadoFirmaAprobDocumento.COMPLETADO,
          fechaFirmaAprobacion: new Date(),
        },
        usuarioAuditoria,
        transaction
      )

      // Actualizar el hash del archivo adjunto
      await this.archivoAdjuntoRepository.actualizarHashArchivo(
        archivoAdjunto.id,
        hashArchivoAdjunto,
        usuarioAuditoria,
        transaction
      )

      // Actualizar estado del documento si corresponde
      await this.actualizarEstadoDocumento(
        solicitudAprobacion.idDocumento,
        solicitudAprobacion.fechaModificacionDocumento,
        usuarioAuditoria,
        transaction
      )
    }
    await this.documentoRepository.runTransaction(op)
  }

  private async obtenerSolicitudAprobacion(
    requestUuid: string,
    transaction?: EntityManager
  ): Promise<DatosSolicitudAprobacion> {
    const solicitudAprobacion =
      await this.documentoRepository.buscarSolicitudAprobacionArchivoGeneradoPorRequestUuid(
        requestUuid,
        transaction
      )
    if (solicitudAprobacion) return solicitudAprobacion

    return await this.documentoRepository.buscarSolicitudAprobacionArchivoAdjuntoPorRequestUuid(
      requestUuid,
      transaction
    )
  }

  /**
   * Actualizar el estado del documento(FIRMADO), si se ha aprobado el archivo generado y todos los adjuntos
   */
  private async actualizarEstadoDocumento(
    idDocumento: string,
    fechaModificacionDocumento: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const tiposParticipacion = [
      ParamTipoParticipacionDoc.DE,
      ParamTipoParticipacionDoc.VIA,
      ParamTipoParticipacionDoc.PARA,
    ]
    // Verificar si el archivo generado ha sido aprobado por todos los participantes
    const cantidadParticipantes =
      await this.documentoRepository.obtenerCantidadParticipantes(
        idDocumento,
        tiposParticipacion,
        transaction
      )
    const cantidadParticipantesQueAprobaron =
      await this.documentoRepository.obtenerCantidadParticipantesQueAprobaron(
        idDocumento,
        tiposParticipacion,
        transaction
      )

    // Verificar si existe algun archivo adjunto pendiente de aprobación
    const existenAdjuntosPendientesFirmaAprobacion =
      await this.firmaAprobArchivoAdjuntoRepository.cantidadAdjuntosPendientesDeFirmaAprobacionPorIdDocumento(
        idDocumento,
        transaction
      )

    // Si el archivo generado y todos los adjuntos estan aprobados, entonces actualizar estado del documento
    if (!existenAdjuntosPendientesFirmaAprobacion) {
      const fechaModificacion = new Date(fechaModificacionDocumento) // la fecha no debe cambiar al aprobar
      const datosActualizar: Partial<Documento> = new Documento({
        ...(cantidadParticipantes === cantidadParticipantesQueAprobaron && {
          estado: EstadoDocumento.FIRMADO,
        }),
        adjuntosAprobadosFirmados: !existenAdjuntosPendientesFirmaAprobacion,
        fechaModificacion,
      })

      await this.documentoRepository.actualizar(
        idDocumento,
        datosActualizar,
        usuarioAuditoria,
        transaction
      )
    }
  }
}
