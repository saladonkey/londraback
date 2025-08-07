import { BaseService } from '../../../../common/base'
import {
  BadRequestException,
  Injectable,
  NotFoundException,
  PreconditionFailedException,
} from '@nestjs/common'
import { EntityManager } from 'typeorm'
import { ParamValidezLegal } from '../../../../common/constants/parametro.enum'
import { Messages } from '../../../../common/constants/response-messages'
import { EstadoDocumento, TipoArchivo } from '../constant'
import {
  STORAGE_NFS_PATH_ADJUNTOS,
  STORAGE_NFS_PATH_DOCUMENTOS,
} from '../../../../common/constants'
import { FileService } from '../../../../common/lib/file.service'
import { ArchivoAdjunto, ArchivoGenerado, Documento } from '../entity'
import {
  getFileBase64,
  getHash256,
} from '../../../../common/lib/hash-sum.module'
import {
  DatosFirma,
  DocumentoArchivoDto,
  IdPdfBase64Dto,
  PdfBase64Dto,
  RegistroLoteFirmaDto,
  ValidacionFirma,
} from '../../bandeja-documentos/dto/firma-digital.dto'
import { AprobacionFirmaService } from '../../aprobaciones-firmas/service'
import { DocumentoService } from './documento.service'
import {
  FirmaAprobArchivoAdjunto,
  FirmaAprobDocumento,
} from '../../aprobaciones-firmas/entity'
import { EstadoFirmaAprobDocumento } from '../../aprobaciones-firmas/constant'
import { FirmaDigitalService } from '../../../../core/external-services/firma-digital/firma-digital.service'
import { UtilService } from '../../../../common/lib/util.service'

interface DatosFirmaRegistroDto {
  idDocumento: string
  paramFirma: IdPdfBase64Dto
  firmaBase64: string
  usuarioAuditoria: string
  transaction: EntityManager
}

@Injectable()
export class FirmaDocumentoService extends BaseService {
  constructor(
    private documentoService: DocumentoService,
    private firmaService: AprobacionFirmaService,
    private validacionFirma: FirmaDigitalService
  ) {
    super()
  }

  private async verificarAdjuntoFirmado(
    idPropietario: string,
    nameAdjunto: string,
    transaction: EntityManager
  ): Promise<string | null> {
    const usuario = await this.documentoService.buscarUsuarioRolPorId(
      idPropietario,
      transaction
    )
    if (!usuario) return null
    const { persona } = usuario
    const fileAdjunto = await FileService.readFileWithoutEncoding(
      `${STORAGE_NFS_PATH_ADJUNTOS}${nameAdjunto}`
    )
    const validaciones = await this.verificarFirmaDigital(fileAdjunto)
    if (validaciones.length === 0) return null
    const firma = validaciones.some((item) =>
      item.ci.includes(persona.nroDocumento)
    )
    return firma ? fileAdjunto.toString('base64') : null
  }

  async obtenerDocumentosBase64Lote(
    idDocumentos: string[],
    usuarioAuditoria: string
  ) {
    const objLog = { idDocumentos, usuarioAuditoria }
    this.logInfo(objLog, 'obteniendo documentos base 64 en lote')
    let listBase64: PdfBase64Dto[] = []
    let idDocumentoName: DocumentoArchivoDto[] = []
    for (const idDocumento of idDocumentos) {
      const lista = await this.obtenerDocumentosBase64(
        idDocumento,
        usuarioAuditoria
      )
      listBase64 = listBase64.concat(lista)
      idDocumentoName = idDocumentoName.concat(
        lista.map((key) => ({ name: key.name, idDocumento: idDocumento }))
      )
    }
    return {
      idDocumentoName,
      firmaBase64: {
        format: 'pades',
        language: 'es',
        archivo: listBase64,
      },
    }
  }

  async obtenerDocumentosBase64(
    idDocumento: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const op = async (transaction: EntityManager) => {
      const objLog = { idDocumento, usuarioAuditoria }
      this.logInfo(objLog, 'obteniendo documentos en base 64')
      const documento = await this.obtenerYValidarDocumento(
        idDocumento,
        usuarioAuditoria,
        transaction
      )
      const firmaAprobacion = await this.firmaService.buscarParticipacionFirma(
        idDocumento,
        usuarioAuditoria,
        TipoArchivo.GENERADO,
        transaction
      )
      if (firmaAprobacion?.estado === EstadoFirmaAprobDocumento.COMPLETADO)
        throw new PreconditionFailedException(Messages.DOCUMENT_ALREADY_SIGNED)
      const listBase64: PdfBase64Dto[] = []
      const archivoBase64 = await this.obtenerBase64(
        TipoArchivo.GENERADO,
        documento.archivoGenerado
      )
      listBase64.push(archivoBase64)
      if (documento.idUsuarioPropietario === usuarioAuditoria) {
        const adjuntos =
          await this.documentoService.buscarArchivosAdjuntoPorIdDoc(
            idDocumento,
            transaction
          )
        for (const adjunto of adjuntos) {
          const tipoArchivo = TipoArchivo.ADJUNTO
          const firmaBase64 = await this.verificarAdjuntoFirmado(
            usuarioAuditoria,
            adjunto.nombreFisico,
            transaction
          )
          if (firmaBase64) {
            await this.registrarDocumentoFirmado({
              idDocumento: documento.id,
              paramFirma: {
                idDocumento,
                idArchivo: adjunto.id,
                tipoArchivo,
              },
              firmaBase64,
              usuarioAuditoria,
              transaction,
            })
          } else {
            const firmaAprobacion =
              await this.firmaService.buscarParticipacionFirma(
                idDocumento,
                usuarioAuditoria,
                tipoArchivo,
                transaction
              )
            if (
              firmaAprobacion?.estado !== EstadoFirmaAprobDocumento.COMPLETADO
            ) {
              const adjuntoBase64 = await this.obtenerBase64(
                tipoArchivo,
                adjunto
              )
              listBase64.push(adjuntoBase64)
            }
          }
        }
      }
      return listBase64
    }
    return transaction
      ? await op(transaction)
      : await this.documentoService.runTransaction(op)
  }

  private obtenerFilesBase64(
    idDocumento: string,
    files: PdfBase64Dto[]
  ): PdfBase64Dto[] {
    return files.filter((item) => {
      const params = this.obtenerParametrosFirma(item)
      return params.idDocumento === idDocumento
    })
  }

  private filtrarIdsDocumento(datosLote: RegistroLoteFirmaDto) {
    const { idDocumentoName, files } = datosLote
    const idDocumentos: string[] = []
    idDocumentoName.forEach((item) => {
      if (!idDocumentos.includes(item.idDocumento)) {
        idDocumentos.push(item.idDocumento)
      }
    })
    return idDocumentos.map((id) => {
      return {
        idDocumento: id,
        files: this.obtenerFilesBase64(id, files),
      }
    })
  }

  async registrarLoteFirmaBase64(
    datosLote: RegistroLoteFirmaDto,
    usuarioAuditoria: string
  ) {
    const { idDocumentoName, files } = datosLote
    const objLog = { idDocumentoName, usuarioAuditoria, files: files.length }
    let confirmados = 0
    let errores = 0
    const op = async (transaction: EntityManager) => {
      const datosFiltrados = this.filtrarIdsDocumento(datosLote)
      for (const datos of datosFiltrados) {
        try {
          const { idDocumento, files } = datos
          await this.registrarFirmaBase64(
            idDocumento,
            files,
            usuarioAuditoria,
            transaction
          )
          confirmados += 1
        } catch (e) {
          this.logError(objLog, e)
          errores += 1
          throw new PreconditionFailedException(
            UtilService.obtenerErrorServicio(e)
          )
        }
      }
    }
    await this.documentoService.runTransaction(op)
    return { confirmados, errores }
  }

  async registrarFirmaBase64(
    idDocumento: string,
    files: PdfBase64Dto[],
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const objLog = { idDocumento, usuarioAuditoria, files: files.length }
    this.logInfo(objLog, 'iniciando registro de archivos firmados')
    await this.obtenerYValidarDocumento(
      idDocumento,
      usuarioAuditoria,
      transaction
    )
    for (const pdfFirmado of files) {
      const params = this.obtenerParametrosFirma(pdfFirmado)
      const log = { ...objLog, ...params }
      this.logInfo(log, 'registrando archivo')
      await this.registrarDocumentoFirmado({
        idDocumento,
        paramFirma: params,
        firmaBase64: pdfFirmado.base64,
        usuarioAuditoria,
        transaction,
      })
    }
    await this.verificarEstadoFirmadoDocumento(
      idDocumento,
      usuarioAuditoria,
      transaction
    )
    return objLog
  }

  private async registrarDocumentoFirmado({
    idDocumento,
    paramFirma,
    firmaBase64,
    usuarioAuditoria,
    transaction,
  }: DatosFirmaRegistroDto) {
    const { idArchivo, tipoArchivo } = paramFirma
    const archivo = await this.documentoService.buscarArchivoPorId(
      idArchivo,
      tipoArchivo,
      transaction
    )
    if (!archivo) throw new NotFoundException(Messages.DOCUMENTO_NOT_FOUND)
    await this.guardarArchivoFirmado(
      archivo.nombreFisico,
      firmaBase64,
      tipoArchivo
    )
    const aprobacionFirma = await this.firmaService.buscarParticipacionFirma(
      idDocumento,
      usuarioAuditoria,
      tipoArchivo,
      transaction
    )
    if (aprobacionFirma?.estado === EstadoFirmaAprobDocumento.COMPLETADO)
      throw new PreconditionFailedException(Messages.DOCUMENT_ALREADY_SIGNED)
    const datosRegistro = await this.obtenerDatosRegistroFirma(
      idDocumento,
      tipoArchivo,
      archivo.id,
      usuarioAuditoria,
      aprobacionFirma?.idParticipanteDoc,
      transaction
    )
    if (aprobacionFirma) {
      await this.firmaService.actualizarRegistroFirma(
        aprobacionFirma.id,
        datosRegistro,
        usuarioAuditoria,
        tipoArchivo,
        transaction
      )
    } else {
      await this.firmaService.crearRegistroFirma(
        datosRegistro,
        usuarioAuditoria,
        tipoArchivo,
        transaction
      )
    }
    await this.documentoService.actualizarHashArchivo(
      archivo.id,
      getHash256(firmaBase64),
      usuarioAuditoria,
      tipoArchivo,
      transaction
    )
  }

  private async obtenerYValidarDocumento(
    idDocumento: string,
    usuarioFirma: string,
    transaction: EntityManager
  ) {
    const documento = await this.documentoService.obtenerPorId(
      idDocumento,
      transaction
    )
    if (!documento) throw new NotFoundException(Messages.DOCUMENTO_NOT_FOUND)
    if (
      documento.plantillaDoc?.datosPlantilla?.validezLegal !==
      ParamValidezLegal.FIRMA_DIGITAL
    )
      throw new PreconditionFailedException(Messages.DOCUMENTO_NOT_FOUND)
    if (documento.estado !== EstadoDocumento.REVISADO)
      throw new PreconditionFailedException(Messages.DOCUMENTO_NOT_FOUND)
    if (
      !documento.participantes.some((item) => item.idUsuario === usuarioFirma)
    )
      throw new PreconditionFailedException(Messages.DOCUMENTO_NO_PROPIETARIO)
    return documento
  }

  private async obtenerBase64(
    tipoArchivo: TipoArchivo,
    file: ArchivoGenerado | ArchivoAdjunto | null
  ): Promise<PdfBase64Dto> {
    if (!file)
      throw new PreconditionFailedException(
        Messages.EXCEPTION_PRECONDITION_FAILED
      )
    const { id: idArchivo, nombreFisico, idDocumento } = file
    const path =
      tipoArchivo === TipoArchivo.GENERADO
        ? STORAGE_NFS_PATH_DOCUMENTOS
        : STORAGE_NFS_PATH_ADJUNTOS
    const base64 = await getFileBase64(`${path}${nombreFisico}`)
    if (!base64) throw new NotFoundException(Messages.DOCUMENTO_NOT_FOUND)
    return {
      name: `${idDocumento}|${idArchivo}|${tipoArchivo}`,
      base64: `data:application/pdf;base64,${base64}`,
    }
  }

  private obtenerParametrosFirma(pdfBase64: PdfBase64Dto): IdPdfBase64Dto {
    const { name: clave } = pdfBase64
    if (!clave.includes('|'))
      throw new PreconditionFailedException(Messages.EXCEPTION_BAD_REQUEST)
    const [idDocumento, idArchivo, tipoArchivo] = clave.split('|')
    if (!idDocumento || !idArchivo || !tipoArchivo)
      throw new PreconditionFailedException(Messages.EXCEPTION_BAD_REQUEST)
    return { idDocumento, idArchivo, tipoArchivo: tipoArchivo as TipoArchivo }
  }

  private async obtenerDatosRegistroFirma(
    idDocumento: string,
    tipoArchivo: TipoArchivo,
    idArchivoAdjunto: string,
    idUsuario: string,
    idParticipanteDoc: string | undefined,
    transaction: EntityManager
  ): Promise<FirmaAprobDocumento | FirmaAprobArchivoAdjunto> {
    if (!idParticipanteDoc) {
      const participante =
        await this.documentoService.buscarParticipacionDocumento(
          idDocumento,
          idUsuario,
          transaction
        )
      if (!participante)
        throw new PreconditionFailedException(Messages.DOCUMENTO_NOT_FOUND)
      idParticipanteDoc = participante.id
    }
    const updateData: Record<string, any> = {
      fechaFirmaAprobacion: new Date(),
      validezLegal: ParamValidezLegal.FIRMA_DIGITAL,
      estado: EstadoFirmaAprobDocumento.COMPLETADO,
    }
    if (tipoArchivo === TipoArchivo.GENERADO) {
      return new FirmaAprobDocumento({
        ...updateData,
        idDocumento,
        idParticipanteDoc,
      })
    }
    return new FirmaAprobArchivoAdjunto({
      ...updateData,
      idArchivoAdjunto,
      idParticipanteDoc,
    })
  }

  private async guardarArchivoFirmado(
    nombreArchivo: string,
    firmaBase64: string,
    tipoArchivo: TipoArchivo
  ) {
    const path =
      tipoArchivo === TipoArchivo.GENERADO
        ? STORAGE_NFS_PATH_DOCUMENTOS
        : STORAGE_NFS_PATH_ADJUNTOS
    const pathFile = `${path}${nombreArchivo}`
    await FileService.writeFile(pathFile, Buffer.from(firmaBase64, 'base64'))
    const createdFile = await FileService.existFile(pathFile)
    if (!createdFile) throw new Error('No se pudo guardar el archivo firmado')
  }

  private async verificarEstadoFirmadoDocumento(
    idDocumento: string,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    this.logInfo({ idDocumento, usuarioAuditoria }, 'verificando firmados')
    const validacionDocumento = await this.validarDocumentosFirmados(
      idDocumento,
      transaction
    )
    const validacionAdjunto = await this.validarAdjuntosFirmados(
      idDocumento,
      transaction
    )
    if (validacionDocumento && validacionAdjunto) {
      await this.documentoService.actualizarDocumento(
        idDocumento,
        { estado: EstadoDocumento.FIRMADO },
        usuarioAuditoria,
        transaction
      )
    }
  }

  private async validarDocumentosFirmados(
    idDocumento: string,
    transaction: EntityManager
  ): Promise<boolean> {
    const documento = await this.documentoService.buscarDocumentosFirmados(
      idDocumento,
      TipoArchivo.GENERADO,
      transaction
    )
    if (!documento) return false
    const { firmaAprobList } = documento as Documento
    if (firmaAprobList.length === 0) return false
    return firmaAprobList.every(
      (item) => item.estado === EstadoFirmaAprobDocumento.COMPLETADO
    )
  }

  private async validarAdjuntosFirmados(
    idDocumento: string,
    transaction: EntityManager
  ): Promise<boolean> {
    const adjuntos = await this.documentoService.buscarDocumentosFirmados(
      idDocumento,
      TipoArchivo.ADJUNTO,
      transaction
    )
    if (!adjuntos) return false
    const { archivoAdjuntoList } = adjuntos
    if (archivoAdjuntoList.length === 0) return true
    return archivoAdjuntoList.every((item) => !!item.hashArchivo)
  }

  async verificarFirmaDigital(file: Buffer): Promise<DatosFirma[]> {
    const base64 = file.toString('base64')
    const result: ValidacionFirma[] =
      await this.validacionFirma.validarFirma(base64)
    const firmasValidas: DatosFirma[] = []
    if (!Array.isArray(result) || result.length === 0) return firmasValidas
    for (const datosFirma of result) {
      const validado = this.validarDatosFirma(datosFirma)
      if (!validado)
        throw new BadRequestException(Messages.DOCUMENT_WITHOUT_SIGN)
      const { nombreSignatario, emailSignatario, ci } = datosFirma.certificado
      const { fechaFirma } = datosFirma
      firmasValidas.push({
        nombreSignatario,
        emailSignatario,
        ci,
        fechaFirma,
      })
    }
    return firmasValidas
  }

  private validarDatosFirma(data: ValidacionFirma): boolean {
    const { noModificado, cadenaConfianza, firmadoDuranteVigencia } = data
    return noModificado && cadenaConfianza && firmadoDuranteVigencia
  }
}
