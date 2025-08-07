import { Injectable, PreconditionFailedException } from '@nestjs/common'
import { BaseService } from '../../../common/base'
import { AprobacionDocumentoRepository } from '../repository/aprobacion-documento.repository'
import { EntityManager } from 'typeorm'
import { Messages } from '../../../common/constants/response-messages'
import { EstadoFirmaAprobDocumento } from '../../correspondencia/aprobaciones-firmas/constant'
import {
  EstadoDocumento,
  TipoArchivo,
} from '../../correspondencia/documentos/constant'
import {
  STORAGE_NFS_PATH_ADJUNTOS,
  STORAGE_NFS_PATH_DOCUMENTOS,
} from '../../../common/constants'
import path from 'path'
import { getFileBase64 } from '../../../common/lib/hash-sum.module'
import { sha256 } from '../../storage/utils/subir-archivo.utils'
import {
  IAprobacionRequest,
  IDatosDocumento,
  ISolicitudMultiple,
} from '../../../core/external-services/iop/aprobaciones-ciudadania/types'
import { TextService } from '../../../common/lib/text.service'
import { AprobacionCiudadaniaService } from '../../../core/external-services/iop/aprobaciones-ciudadania/aprobacion-ciudadania.service'
import {
  FirmaAprobArchivoAdjunto,
  FirmaAprobDocumento,
} from '../../correspondencia/aprobaciones-firmas/entity'
import { ParticipanteAuditoria } from '../../../common/dto/abstract-controller.dto'
import {
  ParamTipoParticipanteHR,
  ParamValidezLegal,
} from '../../../common/constants/parametro.enum'
import { FileService } from '../../../common/lib/file.service'
import { ConfigService } from '@nestjs/config'
import { AdjuntoFirmAprob, ArchivosPdfParaAprobarType } from '../types'
import { UtilService } from '../../../common/lib/util.service'

@Injectable()
export class AprobacionDocumentoService extends BaseService {
  constructor(
    private aprobacionDocumentoRepository: AprobacionDocumentoRepository,
    private aprobacionCiudadaniaService: AprobacionCiudadaniaService,
    private configService: ConfigService
  ) {
    super()
  }

  async aprobarDocumentoCreadoPorUsuarioExterno(
    idDocumento: string,
    idUsuario: string,
    participante: ParticipanteAuditoria,
    accessToken: string,
    transaction: EntityManager
  ) {
    // Participantes
    if (
      ![
        ParamTipoParticipanteHR.USUARIO,
        ParamTipoParticipanteHR.ENTIDAD,
      ].includes(participante.tipo)
    )
      throw new PreconditionFailedException(
        Messages.APROBACION_ROLES_EXTERNOS_PERMITIDOS
      )

    // Documento
    const documento =
      await this.aprobacionDocumentoRepository.buscarDocumentoPorIdDocumento(
        idDocumento,
        transaction
      )
    if (!documento) {
      throw new PreconditionFailedException(
        Messages.APROBACION_DOCUMENTO_NO_EXISTE_VALIDO_DOCUMENTO
      )
    }
    if (documento.estado !== EstadoDocumento.REVISADO) {
      throw new PreconditionFailedException(
        'El documento debe estar en estado REVISADO'
      )
    }
    if (documento.idUsuario !== idUsuario) {
      throw new PreconditionFailedException(
        'El documento solo puede ser aprobado por el propietario(DE)'
      )
    }

    // Solicitud de aprobación
    const solicitudAprobacion =
      await this.aprobacionDocumentoRepository.buscarSolicitudAprobacionGeneradoPorIdDocumentoYIdParticipante(
        idDocumento,
        idUsuario,
        transaction
      )
    if (!solicitudAprobacion) {
      throw new PreconditionFailedException(
        'La solicitud de aprobación no existe'
      )
    }

    if (
      solicitudAprobacion.estado !== EstadoFirmaAprobDocumento.PENDIENTE ||
      solicitudAprobacion.validezLegal !== ParamValidezLegal.CIUDADANIA_DIGITAL
    ) {
      throw new PreconditionFailedException(
        'El documento no esta en estado pendiente y/o validez no corresponde a ciudadanía digital'
      )
    }

    // [OK] Aprobar

    // Archivo físico
    const archivoGenerado =
      await this.aprobacionDocumentoRepository.buscarArchivoGeneradoPorIdDocumento(
        idDocumento,
        transaction
      )
    if (!archivoGenerado) {
      throw new PreconditionFailedException('No existe el documento generado')
    }

    // codigoSolicitud
    const codigoSolicitudAprobacion = TextService.generateUuid()
    const firmaAprobacion: Partial<FirmaAprobDocumento> = {
      codigoSolicitudAprobacion: codigoSolicitudAprobacion,
    }

    await this.aprobacionDocumentoRepository.actualizarFirmaAprobacion(
      solicitudAprobacion.id,
      firmaAprobacion,
      idUsuario,
      transaction
    )

    // Enviar datos para aprobar
    const rutaCompletaArchivoGenerado = path.resolve(
      String(STORAGE_NFS_PATH_DOCUMENTOS),
      `${archivoGenerado.nombreFisico}`
    )

    const descripcionSolicitud = `LONDRA ${documento.cite || documento.id}`
    return await this.armarSolicitudYEnviarParaAprobacion(
      descripcionSolicitud,
      rutaCompletaArchivoGenerado,
      codigoSolicitudAprobacion,
      accessToken
    )
  }

  async aprobarDocumentoGeneradoCreadoPorUsuarioInterno(
    idDocumento: string,
    idUsuario: string,
    accessToken: string
  ) {
    // Documento
    const documento =
      await this.aprobacionDocumentoRepository.buscarDocumentoPorIdDocumento(
        idDocumento
      )
    if (!documento) {
      throw new PreconditionFailedException(
        Messages.APROBACION_DOCUMENTO_NO_EXISTE_VALIDO_DOCUMENTO
      )
    }
    if (documento.estado !== EstadoDocumento.REVISADO) {
      throw new PreconditionFailedException(
        'El documento debe estar en estado REVISADO'
      )
    }
    //Propietario del documento = usuario logeado, verificar que haya firmado todos los adjuntos
    if (documento.idUsuario === idUsuario) {
      const cantidadAdjuntosPendientesAprobacion =
        await this.aprobacionDocumentoRepository.obtenerCantidadAdjuntosPendientesAprobacion(
          documento.id
        )
      if (cantidadAdjuntosPendientesAprobacion > 0)
        throw new PreconditionFailedException(
          'Antes de aprobar el documento principal, debe aprobar los archivos adjuntos pendientes'
        )
    }

    // solicitud de aprobación
    const solicitudAprobacion =
      await this.aprobacionDocumentoRepository.buscarSolicitudAprobacionGeneradoPorIdDocumentoYIdParticipante(
        idDocumento,
        idUsuario
      )
    if (!solicitudAprobacion) {
      throw new PreconditionFailedException(
        'La solicitud de aprobación no existe'
      )
    }

    if (
      solicitudAprobacion.estado !== EstadoFirmaAprobDocumento.PENDIENTE ||
      solicitudAprobacion.validezLegal !== ParamValidezLegal.CIUDADANIA_DIGITAL
    ) {
      throw new PreconditionFailedException(
        'El documento no esta en estado pendiente y/o validez no corresponde a ciudadanía digital'
      )
    }

    // [OK] Aprobar

    // Archivo físico
    const archivoGenerado =
      await this.aprobacionDocumentoRepository.buscarArchivoGeneradoPorIdDocumento(
        idDocumento
      )

    if (!archivoGenerado) {
      throw new PreconditionFailedException('No existe el documento generado')
    }

    // codigoSolicitud
    const codigoSolicitudAprobacion = TextService.generateUuid()
    const firmaAprobacion: Partial<FirmaAprobDocumento> = {
      codigoSolicitudAprobacion: codigoSolicitudAprobacion,
    }

    const op = async (transaction: EntityManager) => {
      await this.aprobacionDocumentoRepository.actualizarFirmaAprobacion(
        solicitudAprobacion.id,
        firmaAprobacion,
        idUsuario,
        transaction
      )

      // Enviar datos para aprobar
      const rutaCompletaArchivoGenerado = path.resolve(
        String(STORAGE_NFS_PATH_DOCUMENTOS),
        `${archivoGenerado.nombreFisico}`
      )

      const descripcionSolicitud = `LONDRA ${documento.cite || documento.id}`
      return await this.armarSolicitudYEnviarParaAprobacion(
        descripcionSolicitud,
        rutaCompletaArchivoGenerado,
        codigoSolicitudAprobacion,
        accessToken
      )
    }
    return await this.aprobacionDocumentoRepository.runTransaction(op)
  }

  // Aprobar adjunto
  async aprobarAdjunto(
    idArchivo: string,
    idUsuario: string,
    accessToken: string
  ) {
    // Documento
    const documento =
      await this.aprobacionDocumentoRepository.buscarDocumentoPorIdArchivoAdjunto(
        idArchivo
      )
    if (!documento) {
      throw new PreconditionFailedException(
        Messages.APROBACION_DOCUMENTO_NO_EXISTE_VALIDO_DOCUMENTO
      )
    }
    if (documento.estado !== EstadoDocumento.REVISADO) {
      throw new PreconditionFailedException(
        'El documento adjunto debe estar en estado REVISADO'
      )
    }
    if (documento.idUsuario !== idUsuario) {
      throw new PreconditionFailedException(
        'El documento adjunto solo puede ser aprobado por el propietario'
      )
    }

    // Solicitud de aprobación
    const solicitudAprobacion =
      await this.aprobacionDocumentoRepository.buscarSolicitudAprobacionAdjuntoPorIdArchivoAdjuntoYIdParticipante(
        idArchivo,
        idUsuario
      )
    if (!solicitudAprobacion) {
      throw new PreconditionFailedException(
        'La solicitud de aprobación no existe'
      )
    }

    if (
      solicitudAprobacion.estado !== EstadoFirmaAprobDocumento.PENDIENTE ||
      solicitudAprobacion.validezLegal !== ParamValidezLegal.CIUDADANIA_DIGITAL
    ) {
      throw new PreconditionFailedException(
        'El documento adjunto no esta en estado pendiente y/o su validez no corresponde a ciudadanía digital'
      )
    }

    // [OK] Aprobar

    // Archivo físico adjunto
    const archivoAdjunto =
      await this.aprobacionDocumentoRepository.buscarArchivoAdjuntoPorId(
        idArchivo
      )
    if (!archivoAdjunto) {
      throw new PreconditionFailedException('No existe el documento adjunto')
    }

    // codigoSolicitud
    const codigoSolicitudAprobacion = TextService.generateUuid()
    const firmaAprobacion: Partial<FirmaAprobArchivoAdjunto> = {
      codigoSolicitudAprobacion: codigoSolicitudAprobacion,
    }

    const op = async (transaction: EntityManager) => {
      await this.aprobacionDocumentoRepository.actualizarFirmaAprobacionAdjunto(
        solicitudAprobacion.id,
        firmaAprobacion,
        idUsuario,
        transaction
      )

      // Enviar datos para aprobar
      const rutaCompletaArchivoAdjunto = path.resolve(
        String(STORAGE_NFS_PATH_ADJUNTOS),
        `${archivoAdjunto.nombreFisico}`
      )

      const descripcionSolicitud = `LONDRA ${documento.cite || documento.id}`
      return await this.armarSolicitudYEnviarParaAprobacion(
        descripcionSolicitud,
        rutaCompletaArchivoAdjunto,
        codigoSolicitudAprobacion,
        accessToken
      )
    }
    return await this.aprobacionDocumentoRepository.runTransaction(op)
  }

  async verificarDocumento(file: Buffer) {
    const resultado = await this.aprobacionCiudadaniaService.verificarDocumento(
      { archivo: file.toString('base64') }
    )
    return resultado
  }

  // Aprobar múltiples documentos a la vez
  async aprobarMultiplesDocumentos(
    ids: string[],
    idUsuario: string,
    accessToken: string,
    multiple: boolean = true,
    transaction?: EntityManager
  ): Promise<{ link: string }> {
    if (ids.length === 0) {
      throw new PreconditionFailedException(
        'Es necesario proporcionar al menos un documento válido'
      )
    }

    const documentos =
      await this.aprobacionDocumentoRepository.buscarMultiplesDocumentosPorIds(
        ids,
        [EstadoDocumento.REVISADO],
        idUsuario,
        transaction
      )
    if (documentos.length !== ids.length) {
      throw new PreconditionFailedException(
        'Uno o más documentos no cumplen con los requisitos necesarios para la aprobación. Revise y vuelva a intentarlo.'
      )
    }

    let archivosPdf: ArchivosPdfParaAprobarType[] = []
    let tamanioTotalArchivos = 0

    // Obtener los documentos en los cuales el propietario es el usuario logeado
    const idsDocumentosDelPropietario: string[] = []
    for (const documento of documentos) {
      if (documento.idUsuarioPropietario === idUsuario) {
        idsDocumentosDelPropietario.push(documento.id)
      }
      // Si el archivo generado esta pendiente de aprobación, incluirlo para en envió a CD
      if (
        documento.estadoFirmaAprobacion === EstadoFirmaAprobDocumento.PENDIENTE
      ) {
        archivosPdf.push({
          nombreFisico: documento.nombreFisico,
          tamanioArchivo: documento.tamanioArchivoGenerado,
          tamanioArchivosAdjuntos: documento.tamanioArchivosAdjuntos,
          tipo: TipoArchivo.GENERADO,
          idFirmaAprobacion: documento.idFirmaAprobacion,
        })
        tamanioTotalArchivos += Number(documento.tamanioArchivoGenerado)
      }
    }
    // Obtener los archivos adjuntos de los documentos que son de su propiedad
    let adjuntos: AdjuntoFirmAprob[] | null = null
    if (idsDocumentosDelPropietario.length > 0) {
      adjuntos =
        await this.aprobacionDocumentoRepository.buscarMultiplesAdjuntos(
          idsDocumentosDelPropietario,
          transaction
        )
    }

    if (adjuntos) {
      for (const adjunto of adjuntos) {
        archivosPdf.push({
          nombreFisico: adjunto.nombreFisico,
          tamanioArchivo: adjunto.tamanioArchivo,
          tipo: TipoArchivo.ADJUNTO,
          idFirmaAprobacion: adjunto.idFirmaAprobacion,
        })
        tamanioTotalArchivos += Number(adjunto.tamanioArchivo)
      }
    }

    if (multiple) {
      // Validar que que todos los archivos, no excedan del tamaño del request global
      this.validarTamanioPeticion(tamanioTotalArchivos)
    }

    if (!multiple) {
      const grupos = this.optimizeGroups(archivosPdf)
      if (!grupos.length) {
        throw new PreconditionFailedException(
          'No se pudo seleccionar un grupo de archivos para la aprobación'
        )
      }
      archivosPdf = grupos[0]
    }

    return await this.procesarAprobacion(
      archivosPdf,
      idUsuario,
      accessToken,
      transaction
    )
  }

  // devuelve el link de redirección para aprobar documentos con CD
  private async procesarAprobacion(
    archivosPdf: ArchivosPdfParaAprobarType[],
    idUsuario: string,
    accessToken: string,
    transaction?: EntityManager
  ): Promise<{ link: string }> {
    const dataAprobacion: ISolicitudMultiple = {
      idTramite: TextService.generateUuid(),
      accessToken,
      documentos: [],
    }
    const op = async (transaction: EntityManager) => {
      for (const archivo of archivosPdf) {
        const rutaCompletaArchivo = path.resolve(
          String(
            archivo.tipo === TipoArchivo.GENERADO
              ? STORAGE_NFS_PATH_DOCUMENTOS
              : STORAGE_NFS_PATH_ADJUNTOS
          ),
          `${archivo.nombreFisico}`
        )
        const documentoBase64 = await getFileBase64(rutaCompletaArchivo)
        const codigoSolicitudAprobacion = TextService.generateUuid()
        const hashDocumento = sha256(documentoBase64)
        const descripcion = `Documentos LONDRA  ${codigoSolicitudAprobacion}`
        const data: IDatosDocumento = {
          tipoDocumento: 'PDF',
          hashDocumento: hashDocumento,
          descripcion: descripcion,
          documento: documentoBase64 as string,
          uuidDocumento: codigoSolicitudAprobacion,
        }
        dataAprobacion.documentos.push(data)

        if (archivo.tipo === TipoArchivo.GENERADO) {
          const firmaAprobacion: Partial<FirmaAprobDocumento> = {
            codigoSolicitudAprobacion,
          }
          await this.aprobacionDocumentoRepository.actualizarFirmaAprobacion(
            archivo.idFirmaAprobacion,
            firmaAprobacion,
            idUsuario,
            transaction
          )
        }

        if (archivo.tipo === TipoArchivo.ADJUNTO) {
          const firmaAprobacion: Partial<FirmaAprobArchivoAdjunto> = {
            codigoSolicitudAprobacion,
          }
          await this.aprobacionDocumentoRepository.actualizarFirmaAprobacionAdjunto(
            archivo.idFirmaAprobacion,
            firmaAprobacion,
            idUsuario,
            transaction
          )
        }
      }
    }

    transaction
      ? await op(transaction)
      : await this.aprobacionDocumentoRepository.runTransaction(op)

    let respuesta: { link: string } = { link: '' }
    try {
      respuesta =
        await this.aprobacionCiudadaniaService.solicitarMultiple(dataAprobacion)
    } catch (err) {
      this.logger.error(err)
    }

    this.logger.info('solicitud', respuesta)

    return respuesta
  }

  private optimizeGroups(documentos) {
    const limiteRequest = UtilService.convertMBtoBytes(
      Number(this.configService.get('LIMIT_REQUEST_SIZE_MB')) || 0
    )
    const docs = documentos.map((doc) => ({
      ...doc,
      tamanio: parseFloat(doc.tamanioArchivo),
    }))

    const grupos: any[][] = [[]]
    let grupoActual = 0

    const docsOrdenados = [...docs].sort((a, b) => b.tamanio - a.tamanio)

    for (const doc of docsOrdenados) {
      let colocado = false

      for (let i = 0; i <= grupoActual; i++) {
        const sumaPotencial =
          grupos[i].reduce((sum, d) => sum + d.tamanio, 0) + doc.tamanio

        if (sumaPotencial <= limiteRequest) {
          grupos[i].push(doc)
          colocado = true
          break
        }
      }

      if (!colocado) {
        grupos.push([doc])
        grupoActual++
      }
    }

    return grupos.filter((grupo) => grupo.length > 0)
  }

  private validarTamanioPeticion(tamanio: number) {
    const limiteMB = this.configService.get(`LIMIT_REQUEST_SIZE_MB`)
    const tamanioMB = tamanio / 1048576
    if (tamanioMB > limiteMB) {
      throw new PreconditionFailedException(
        `El tamaño de los archivos excede de ${limiteMB} MB`
      )
    }
  }

  private async armarSolicitudYEnviarParaAprobacion(
    descripcionSolicitud: string,
    rutaCompletaArchivo: string,
    codigoSolicitudAprobacion: string,
    accessToken: string
  ) {
    const existeArchivo = await FileService.existFile(rutaCompletaArchivo)

    if (!existeArchivo) {
      throw new PreconditionFailedException(
        'No existe el documento generado en el dispositivo de almacenamiento'
      )
    }

    const documentoBase64 = await getFileBase64(rutaCompletaArchivo)
    const hashDocumento = sha256(documentoBase64)

    const dataAprobacion: IAprobacionRequest = {
      tipoDocumento: 'PDF',
      documento: documentoBase64 as string,
      hashDocumento: hashDocumento,
      idTramite: codigoSolicitudAprobacion,
      descripcion: descripcionSolicitud,
      accessToken,
    }
    const respuesta =
      await this.aprobacionCiudadaniaService.solicitar(dataAprobacion)
    return respuesta
  }
}
