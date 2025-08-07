import {
  BadRequestException,
  Injectable,
  NotFoundException,
  PreconditionFailedException,
  UnprocessableEntityException,
} from '@nestjs/common'
import {
  DocumentoService,
  FirmaDocumentoService,
} from '../../documentos/service'
import { ConsultaDocumentoDto } from '../types/consulta-documento.dto'
import { ConsultaDocumentoQR } from '../types/consulta-documento-qr.dto'
import { getHash256 } from '../../../../common/lib/hash-sum.module'
import { EstadoDocumento, TipoArchivo } from '../../documentos/constant'
import { Messages } from '../../../../common/constants/response-messages'
import { ParamValidezLegal } from '../../../../common/constants/parametro.enum'
import { ArchivoAdjunto, ArchivoGenerado } from '../../documentos/entity'
import { BaseService } from '../../../../common/base'
import { UtilService } from '../../../../common/lib/util.service'
import dayjs from 'dayjs'
import { DatosFirma } from '../../bandeja-documentos/dto/firma-digital.dto'
import { AprobacionDocumentoService } from '../../../aprobacion-documento/service/aprobacion-documento.service'
import { FileService } from '../../../../common/lib/file.service'
import { STORAGE_NFS_PATH_DOCUMENTOS } from '../../../../common/constants'
import { EstadoFirmaAprobDocumento } from '../../aprobaciones-firmas/constant'
import {
  validarCite,
  validarCodigoVerificacion,
} from '../../../../common/constants/validacion-cite'
import { isArray } from 'class-validator'

interface ItemAprobacionDoc {
  estado: string
  fechaFirmaAprobacion?: string
  codigoSolicitudAprobacion?: string
  participanteDoc: {
    id: string
    cargo: {
      nombre: string
      tipo: string
    }
    usuario: {
      id: string
      persona: {
        nroDocumento: string
        tipoDocumento: string
        nombres: string
        primerApellido: string
        segundoApellido: string
      }
    }
  }
}

interface DatosFlujo {
  estadoDocumento: string
  nombreFisico: string
  cite: string
  validezLegal: ParamValidezLegal
  firmaAprobList: ItemAprobacionDoc[]
}

export interface DatosValidacionDocumento {
  nombreCompleto: string
  cargo: string
  aprobado: boolean
  fechaAprobacion?: string
}

@Injectable()
export class VerificacionDocumentoService extends BaseService {
  constructor(
    private documentoService: DocumentoService,
    private aprobacionService: AprobacionDocumentoService,
    private firmaService: FirmaDocumentoService
  ) {
    super()
  }
  async verificarPorCodigoCite(datosConsulta: ConsultaDocumentoDto) {
    let { citeDocumento, codigo } = datosConsulta
    citeDocumento = citeDocumento.toUpperCase()
    codigo = codigo.toUpperCase()

    const validacionCite = validarCite(citeDocumento, true)
    if (validacionCite !== true) {
      throw new PreconditionFailedException(validacionCite)
    }

    const validacionCodigo = validarCodigoVerificacion(codigo)
    if (validacionCodigo !== true) {
      throw new PreconditionFailedException(validacionCodigo)
    }

    const result = await this.documentoService.verificarPorCodigoCiteDocumento(
      codigo,
      citeDocumento
    )
    if (!result) {
      throw new BadRequestException(Messages.DOCUMENTO_NOT_FOUND)
    }
    const file = await FileService.readFileWithoutEncoding(
      `${STORAGE_NFS_PATH_DOCUMENTOS}${result.archivoGenerado?.nombreFisico}`
    )
    return await this.verificarDocumento(
      result.archivoGenerado!.id,
      file,
      TipoArchivo.GENERADO
    )
  }

  async verificarPorQR(codigo: ConsultaDocumentoQR) {
    const result = await this.documentoService.verificarPorCodigo(codigo)
    if (!result) {
      throw new BadRequestException(Messages.DOCUMENTO_NOT_FOUND)
    }
    const file = await FileService.readFileWithoutEncoding(
      `${STORAGE_NFS_PATH_DOCUMENTOS}${result.archivoGenerado?.nombreFisico}`
    )
    return await this.verificarDocumento(
      result.archivoGenerado!.id,
      file,
      TipoArchivo.GENERADO
    )
  }

  async verificarDocumentoPdf(file: Buffer) {
    const documentoBase64 = file.toString('base64')
    const hashDocumento = getHash256(documentoBase64)
    let tipoArchivo = TipoArchivo.GENERADO
    const archivo = await this.documentoService.buscarArchivoPorHash(
      hashDocumento,
      tipoArchivo
    )

    let idArchivo = archivo
      ? archivo.archivo.idArchivoGenerado || archivo.archivo.id
      : ''
    let esHistorico = archivo ? archivo.esHistorico : false
    if (!archivo) {
      tipoArchivo = TipoArchivo.ADJUNTO
      const archivos =
        await this.documentoService.buscarArchivoAdjuntoPorHash(hashDocumento)

      if (!archivos || !archivos.archivo || archivos.archivo.length === 0)
        throw new NotFoundException(Messages.DOCUMENTO_NOT_FOUND)

      if (isArray(archivos.archivo) && archivos.archivo.length > 1) {
        this.logger.info(
          'Verificando documento adjunto con mismo hash en diferentes documentos',
          {
            hashDocumento,
            archivos: archivos.archivo.map((a: any) => a.id),
          }
        )

        return await this.verificarDocumentoAdjunto(
          archivos.archivo.map((a) => a.id),
          file,
          archivos.esHistorico
        )
      } else if (archivos.archivo[0] && archivos.archivo) {
        this.logger.info('Verificando documento adjunto', {
          hashDocumento,
          archivo: archivos.archivo[0].id,
        })

        idArchivo =
          archivos.archivo[0].idArchivoAdjunto || archivos.archivo[0].id
        esHistorico = archivos.esHistorico
      }
    }
    return await this.verificarDocumento(
      idArchivo,
      file,
      tipoArchivo,
      esHistorico
    )
  }

  private obtenerDatosFlujo(
    dataDocumento: ArchivoGenerado | ArchivoAdjunto,
    tipoArchivo: TipoArchivo
  ): DatosFlujo {
    const { nombreFisico, documento } = dataDocumento
    const estadoDocumento = documento.estado
    if (
      ![EstadoDocumento.FIRMADO, EstadoDocumento.REVISADO].includes(
        estadoDocumento as EstadoDocumento
      )
    )
      throw new PreconditionFailedException(Messages.DOCUMENTO_NOT_FOUND)

    if (documento.estado === EstadoDocumento.ANULADO)
      throw new PreconditionFailedException(Messages.DOCUMENT_ANULADO)

    const cite = documento.cite.cite
    const validezLegal = documento.plantillaDoc.datosPlantilla
      .validezLegal as ParamValidezLegal
    const firmaAprobList =
      tipoArchivo === TipoArchivo.GENERADO
        ? documento.firmaAprobList
        : dataDocumento['firmaAprobList'] || []
    if (firmaAprobList.length === 0)
      throw new PreconditionFailedException(
        validezLegal === ParamValidezLegal.CIUDADANIA_DIGITAL
          ? Messages.DOCUMENTO_NOT_APROVED
          : Messages.DOCUMENT_WITHOUT_SIGN
      )
    return {
      nombreFisico,
      cite,
      estadoDocumento,
      validezLegal,
      firmaAprobList,
    }
  }
  private async verificarAprobacionCiudadania(
    file: Buffer,
    listaAprobacion: ItemAprobacionDoc[],
    objLog: any
  ): Promise<DatosValidacionDocumento[]> {
    this.logInfo(objLog, 'verificando aprobación en ciudadanía')

    const validacion = await this.aprobacionService.verificarDocumento(file)
    if (!validacion?.verificacionCorrecta)
      return this.armarDatosVerificacion(
        listaAprobacion,
        [],
        ParamValidezLegal.CIUDADANIA_DIGITAL
      )
    const listaCiudadania = validacion.registros.map((item) => ({
      nroDocumento: item.ci,
      fechaAprobacion: item.timestamp,
    }))
    return this.armarDatosVerificacion(
      listaAprobacion,
      listaCiudadania,
      ParamValidezLegal.CIUDADANIA_DIGITAL
    )
  }

  private async verificarFirmaDigital(
    file: Buffer,
    listaAprobacion: ItemAprobacionDoc[],
    objLog: any
  ): Promise<DatosValidacionDocumento[]> {
    this.logInfo(objLog, 'verificando firma digital')
    try {
      const validacion = await this.firmaService.verificarFirmaDigital(file)
      return this.armarDatosVerificacion(
        listaAprobacion,
        validacion,
        ParamValidezLegal.FIRMA_DIGITAL
      )
    } catch (e) {
      this.logError(objLog, e)
      const error = UtilService.obtenerErrorServicio(e)
      throw new PreconditionFailedException(error)
    }
  }

  private async verificarDocumentoAdjunto(
    idArchivos: string[],
    file: Buffer,
    esHistorico: boolean = false
  ) {
    if (esHistorico) {
      throw new UnprocessableEntityException(Messages.OLD_VERSION)
    }
    const dataDocumentos: ArchivoAdjunto[] = []
    for (const idArchivo of idArchivos) {
      const dataDocumento =
        await this.documentoService.obtenerFlujoPorIdArchivoAdjunto(idArchivo)
      if (dataDocumento) dataDocumentos.push(dataDocumento)
    }

    if (dataDocumentos.length === 0)
      throw new NotFoundException(Messages.DOCUMENTO_NOT_FOUND)

    let nombreFisico = ''
    let cite = ''
    let estadoDocumento = ''
    let validezLegal = ''
    let firmaAprobList: ItemAprobacionDoc[] = []

    for (const dataDocumento of dataDocumentos) {
      const {
        nombreFisico: nombreFisicoDoc,
        cite: citeDoc,
        estadoDocumento: estadoDocumentoDoc,
        validezLegal: validezLegalDoc,
        firmaAprobList: firmaAprobListDoc,
      } = this.obtenerDatosFlujo(dataDocumento, TipoArchivo.ADJUNTO)

      const firmaCompleta = firmaAprobList.every(
        (firma) => firma.estado === EstadoFirmaAprobDocumento.COMPLETADO
      )
      // SI LA FIRMA NO ESTA COMPLETA EN ESE DOCUMENTO OMITIMOS EL ADJUNTO
      if (!firmaCompleta) continue

      nombreFisico = nombreFisicoDoc
      cite = citeDoc
      estadoDocumento = estadoDocumentoDoc
      validezLegal = validezLegalDoc
      firmaAprobList = firmaAprobList.concat(firmaAprobListDoc)
    }

    const objLog = {
      nombreFisico,
      estadoDocumento,
      validezLegal,
      tipoArchivo: TipoArchivo.ADJUNTO,
    }
    this.logInfo(objLog, 'Iniciando verificación archivo adjunto')
    const firmaCompleta = firmaAprobList.every(
      (firma) => firma.estado === EstadoFirmaAprobDocumento.COMPLETADO
    )
    if (!firmaCompleta)
      throw new UnprocessableEntityException(Messages.MISSING_APPROVEMENT)
    let datosVerificacion: DatosValidacionDocumento[]
    if (validezLegal === ParamValidezLegal.CIUDADANIA_DIGITAL) {
      datosVerificacion = await this.verificarAprobacionCiudadania(
        file,
        firmaAprobList,
        objLog
      )
    } else {
      datosVerificacion = await this.verificarFirmaDigital(
        file,
        firmaAprobList,
        objLog
      )
    }
    const datos = {
      validezLegal,
      cite,
      nombreDocumento: nombreFisico,
      estadoDocumento,
      datosVerificacion,
      base64: `data:application/pdf;base64,${file.toString('base64')}`,
    }
    this.logger.debug('Datos verificación archivo adjunto', datos)
    return datos
  }

  private async verificarDocumento(
    idArchivo: string,
    file: Buffer,
    tipoArchivo: TipoArchivo,
    esHistorico: boolean = false
  ) {
    if (esHistorico) {
      throw new UnprocessableEntityException(Messages.OLD_VERSION)
    }
    const dataDocumento = await this.documentoService.obtenerFlujoPorIdArchivo(
      idArchivo,
      tipoArchivo
    )
    if (!dataDocumento)
      throw new NotFoundException(Messages.DOCUMENTO_NOT_FOUND)
    const {
      nombreFisico,
      cite,
      estadoDocumento,
      validezLegal,
      firmaAprobList,
    } = this.obtenerDatosFlujo(dataDocumento, tipoArchivo)
    const objLog = { nombreFisico, estadoDocumento, validezLegal, tipoArchivo }
    this.logInfo(objLog, 'Iniciando verificación')
    const firmaCompleta = firmaAprobList.every(
      (firma) => firma.estado === EstadoFirmaAprobDocumento.COMPLETADO
    )
    if (!firmaCompleta)
      throw new UnprocessableEntityException(Messages.MISSING_APPROVEMENT)
    let datosVerificacion: DatosValidacionDocumento[]
    if (validezLegal === ParamValidezLegal.CIUDADANIA_DIGITAL) {
      datosVerificacion = await this.verificarAprobacionCiudadania(
        file,
        firmaAprobList,
        objLog
      )
    } else {
      datosVerificacion = await this.verificarFirmaDigital(
        file,
        firmaAprobList,
        objLog
      )
    }
    return {
      validezLegal,
      cite,
      nombreDocumento: nombreFisico,
      estadoDocumento,
      datosVerificacion,
      base64: `data:application/pdf;base64,${file.toString('base64')}`,
    }
  }

  private armarDatosVerificacion(
    listaAprobacion: ItemAprobacionDoc[],
    listaValidada: (DatosFirma | any)[],
    validezLegal: ParamValidezLegal
  ): DatosValidacionDocumento[] {
    return listaAprobacion.map((item) => {
      const { cargo, usuario } = item.participanteDoc
      let aprobado = false
      let fechaAprobacion
      const datos = listaValidada.find((key) => {
        return validezLegal === ParamValidezLegal.FIRMA_DIGITAL
          ? key.ci.includes(usuario.persona.nroDocumento)
          : key.nroDocumento === usuario.persona.nroDocumento
      })
      if (datos) {
        aprobado = true
        fechaAprobacion = dayjs(
          validezLegal === ParamValidezLegal.FIRMA_DIGITAL
            ? datos.fechaFirma
            : datos.timestamp
        ).format('YYYY-MM-DD HH:mm:ss')
      }
      return {
        nombreCompleto: UtilService.armarInicialesNombre(usuario.persona),
        nroDocumento: usuario.persona.nroDocumento,
        tipoDocumento: usuario.persona.tipoDocumento,
        cargo: this.armarCargo(cargo),
        aprobado,
        fechaAprobacion,
      }
    })
  }

  private armarCargo(cargo?: any) {
    if (!cargo) return 'Sin cargo'
    const { nombre } = cargo
    return `${nombre}`
  }
}
