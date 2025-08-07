import {
  Inject,
  Injectable,
  NotFoundException,
  PreconditionFailedException,
} from '@nestjs/common'
import { BaseService } from '../../../common/base'
import { Messages } from '../../../common/constants/response-messages'
import { ApiExternoPlantillasRepository } from '../repository'
import dayjs from 'dayjs'
import {
  STORAGE_NFS_PATH_ADJUNTOS,
  STORAGE_NFS_PATH_DOCUMENTOS,
} from '../../../common/constants'
import { getFileBase64 } from '../../../common/lib/hash-sum.module'
import path from 'path'
import { FileService } from '../../../common/lib/file.service'
import { EstadoFirmaAprobDocumento } from '../../correspondencia/aprobaciones-firmas/constant'
import { ParamClasificacion } from '../../../common/constants/parametro.enum'
import { Documento } from '../../correspondencia/documentos/entity'
import { DatosSolicitudDto } from '../dto'

@Injectable()
export class ApiExternoPlantillasService extends BaseService {
  constructor(
    @Inject(ApiExternoPlantillasRepository)
    private apiExternoPlantillasRepositorio: ApiExternoPlantillasRepository
  ) {
    super()
  }

  async buscarDocumento(cite: string) {
    const documento =
      await this.apiExternoPlantillasRepositorio.buscarPorCite(cite)

    if (!documento) {
      throw new NotFoundException(Messages.DOCUMENTO_CONSULTADO_NO_ENCONTRADO)
    }

    return {
      id: documento.id,
      asunto: documento.asunto,
      fecha: documento.fecha
        ? dayjs(documento.fecha).format('DD/MM/YYYY')
        : null,
    }
  }

  async obtenerDocumento(datosSolicitudDto: DatosSolicitudDto) {
    const documento =
      await this.apiExternoPlantillasRepositorio.obtenerDetallesDelDocumento(
        datosSolicitudDto
      )

    if (!documento) {
      throw new NotFoundException(Messages.DOCUMENTO_NOT_FOUND)
    }

    await this.verificarAccesoAlDocumento(documento, datosSolicitudDto.ci)

    // Referencias
    const idDocumentoReferencias: string[] = documento.referencias.map(
      (referencia) => referencia.idDocumentoReferencia
    )

    const referencias =
      idDocumentoReferencias.length > 0
        ? await this.apiExternoPlantillasRepositorio.obtenerReferencias(
            idDocumentoReferencias
          )
        : []

    // Aprobaciones y firmas
    const idParticipantes: string[] = documento.firmaAprobList.map(
      (participante) => participante.idParticipanteDoc
    )

    const datosParticipantes =
      idParticipantes.length > 0
        ? await this.apiExternoPlantillasRepositorio.obtenerFirmasAprobaciones(
            idParticipantes
          )
        : []

    if (!documento.archivoGenerado?.nombreFisico) {
      throw new PreconditionFailedException(
        'No es posible obtener el archivo pdf del documento'
      )
    }

    const rutaCompletaArchivo = await this.verificarExistenciaArchivo(
      documento.archivoGenerado.nombreFisico,
      STORAGE_NFS_PATH_DOCUMENTOS
    )

    // Base64 del documento
    const documentoBase64 = await getFileBase64(rutaCompletaArchivo)

    // Armar la respuesta
    const datosDocumento = {
      base64: documentoBase64,
      referencias: referencias.map((ref) => ({
        ...ref,
        fecha: ref.fecha ? dayjs(ref.fecha).format('DD/MM/YYYY') : null,
      })),
      referenciasExternas: [],
      adjuntos: documento.archivoAdjuntoList.map((adjunto) => ({
        id: adjunto.nombreFisico.replace('.pdf', ''),
        nombreOriginal: adjunto.nombreOriginal,
      })),
      firmasDocumentos: this.armarDatosDeFirmasAprobaciones(
        documento.firmaAprobList,
        datosParticipantes
      ),
    }

    return datosDocumento
  }

  async obtenerArchivoAdjunto(nombreFisico: string, nroDocumento: string) {
    const nombreFisicoCompleto = `${nombreFisico}.pdf`

    const documento =
      await this.apiExternoPlantillasRepositorio.obtenerDocumentoDelAdjunto(
        nombreFisicoCompleto
      )

    if (!documento) {
      throw new NotFoundException(
        'El documento asociado al archivo adjunto no existe'
      )
    }

    await this.verificarAccesoAlDocumento(documento, nroDocumento)

    const rutaCompletaArchivo = await this.verificarExistenciaArchivo(
      nombreFisicoCompleto,
      STORAGE_NFS_PATH_ADJUNTOS
    )

    const documentoBase64 = await getFileBase64(rutaCompletaArchivo)

    return {
      base64: documentoBase64,
    }
  }

  private async verificarAccesoAlDocumento(
    documento: Documento,
    nroDocumento: string
  ) {
    // Confidencial: Verificar que el solicitante haya participado en el flujo del documento
    if (documento.resumen.clasificacion === ParamClasificacion.CONFIDENCIAL) {
      const participante =
        await this.apiExternoPlantillasRepositorio.verificarParticipacionEnDocumento(
          documento.id,
          nroDocumento
        )
      if (!participante) {
        throw new PreconditionFailedException(
          `Este documento no está disponible para su acceso porque es confidencial y usted no está autorizado para verlo.`
        )
      }
    }

    // Secreto: Solo la MAE podrá ver el documento
    if (documento.resumen.clasificacion === ParamClasificacion.SECRETO) {
      const mae =
        await this.apiExternoPlantillasRepositorio.verificarCargoMAE(
          nroDocumento
        )
      if (!mae) {
        throw new PreconditionFailedException(
          `Este documento no está disponible para su acceso porque es secreto y usted no está autorizado para verlo.`
        )
      }
    }
  }

  private async verificarExistenciaArchivo(
    nombreFisico: string,
    storage: string
  ) {
    const rutaCompletaArchivo = path.resolve(String(storage), `${nombreFisico}`)

    const existeArchivo = await FileService.existFile(rutaCompletaArchivo)

    if (!existeArchivo) {
      throw new PreconditionFailedException(
        'El documento no se encuentra en el dispositivo de almacenamiento.'
      )
    }
    return rutaCompletaArchivo
  }

  private armarDatosDeFirmasAprobaciones(a, b) {
    return a.map((itemA) => {
      const itemB = b.find(
        (item) => item.idParticipanteDoc === itemA.idParticipanteDoc
      )
      return {
        nombrePersona: itemB.nombrePersona,
        validezLegal: itemA.validezLegal,
        firmado: itemA.estado === EstadoFirmaAprobDocumento.COMPLETADO,
        fechaAprobacionFirma: itemA.fechaFirmaAprobacion
          ? dayjs(itemA.fechaFirmaAprobacion).format('DD/MM/YYYY')
          : null,
      }
    })
  }
}
