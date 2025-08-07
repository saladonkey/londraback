import {
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  PreconditionFailedException,
} from '@nestjs/common'
import { BaseService } from '../../../../common/base'
import { TipoParticipanteDto } from '../dto'
import { ParticipanteAuditoria } from '../../../../common/dto/abstract-controller.dto'
import { EstadoDocumento } from '../../documentos/constant'
import path from 'path'
import {
  STORAGE_NFS_PATH_ADJUNTOS,
  STORAGE_NFS_PATH_DOCUMENTOS,
  STORAGE_NFS_PATH_TEMPORAL,
} from '../../../../common/constants'
import { FileService } from '../../../../common/lib/file.service'
import { PlantillaService } from '../../../admin/plantillas/service'
import {
  ArchivoAdjuntoRepository,
  ArchivoGeneradoRepository,
} from '../../documentos/repository'
import {
  ParamTipoParticipacionDoc,
  ParamValidezLegal,
} from '../../../../common/constants/parametro.enum'
import { RevisionDocService } from '../../revisiones-doc/service'
import { DatosPlantillaDocumentoDto } from '../../documentos/dto'
import { DatoJSON } from '../../../admin/plantillas/constant'
import { EtiquetaComponente } from '../../../componentes'
import {
  ParticipanteDocItem,
  RevisionParticipanteDocType,
  ValorFlujoAprobacion,
} from '../../../componentes/flujo-aprobacion/types'
import { EstadoRevision } from '../../revisiones-doc/contant'
import { EstadoFirmaAprobDocumento } from '../../aprobaciones-firmas/constant'
import { VerificaAccesoDocumentoService } from './verifica-acceso-documento.service'

@Injectable()
export class DocumentosStorageService extends BaseService {
  constructor(
    @Inject(ArchivoGeneradoRepository)
    private archivoGeneradoRepositorio: ArchivoGeneradoRepository,
    @Inject(ArchivoAdjuntoRepository)
    private archivoAdjuntoRepositorio: ArchivoAdjuntoRepository,
    private plantillaServicio: PlantillaService,
    private revisionDocServicio: RevisionDocService,
    private verificaAccesoDocumentoServicio: VerificaAccesoDocumentoService
  ) {
    super()
  }

  async obtenerPdfTemporal(
    idDocumento: string,
    datos: TipoParticipanteDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string
  ) {
    const documento =
      await this.verificaAccesoDocumentoServicio.verificaAccesoPorIdDocumento(
        idDocumento,
        {
          mensajeError: 'No tiene permisos suficientes para ver este documento',
        },
        usuarioAuditoria,
        participante,
        datos.realizarAccionComo
      )

    if (documento.archivoGenerado?.nombreFisico) {
      const pathDocumento = path.resolve(
        String(STORAGE_NFS_PATH_DOCUMENTOS),
        documento.archivoGenerado?.nombreFisico
      )
      this.logger.info('Retorna archivo generado de documento', pathDocumento)
      return pathDocumento
    }

    const pathDocTemporal = path.resolve(
      String(STORAGE_NFS_PATH_TEMPORAL),
      'documentos',
      `${documento.id}.pdf`
    )
    const existFile = await FileService.existFile(pathDocTemporal)

    if (
      documento.idUsuarioPropietario !== usuarioAuditoria ||
      (documento.idUsuarioPropietario === usuarioAuditoria &&
        ![
          EstadoDocumento.BORRADOR,
          EstadoDocumento.OBSERVADO,
          EstadoDocumento.ASOCIACION_RECHAZADA,
        ].includes(documento.estado as EstadoDocumento) &&
        existFile)
    ) {
      this.logger.info('Retorna archivo temporal de documento', pathDocTemporal)
      return pathDocTemporal
    }

    if (!documento.idCite) {
      // PARA crear automáticamente la carpeta "template/documentos"
      const documentosTemplatePath = path.resolve(
        STORAGE_NFS_PATH_TEMPORAL,
        'documentos'
      )
      await FileService.createDir(documentosTemplatePath)

      const nombreArchivo = await this.plantillaServicio.generarPdfPlantilla(
        false,
        documento.plantillaDoc.datosPlantilla,
        documento.datos.map((item) => ({
          clave: `${item.clave}`,
          valor: item.valor,
        })),
        documento.idCite !== null,
        true,
        `${idDocumento}.pdf`,
        documentosTemplatePath
      )
      const pathArchivo = path.resolve(
        documentosTemplatePath,
        `${nombreArchivo}`
      )
      return pathArchivo
    }

    throw new PreconditionFailedException(
      'Hubo un error al generar el archivo PDF.'
    )
  }

  async obtenerHtmlTemporal(
    idDocumento: string,
    datos: TipoParticipanteDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string
  ) {
    const doc =
      await this.verificaAccesoDocumentoServicio.verificaAccesoPorIdDocumento(
        idDocumento,
        {
          mensajeError: 'No tiene permisos suficientes para ver este documento',
        },
        usuarioAuditoria,
        participante,
        datos.realizarAccionComo
      )

    const valores = doc.datos

    if (
      doc.estado !== EstadoDocumento.BORRADOR &&
      doc.estado !== EstadoDocumento.OBSERVADO
    ) {
      const {
        valorFlujoAprobacion,
        compFlujoAprobacion,
        compFlujoAprobacionInvisible,
      } = await this.valorRevisionesDocumento(
        idDocumento,
        doc.plantillaDoc.datosPlantilla.validezLegal,
        doc.revisionDoc?.cicloActual,
        doc.plantillaDoc.datosPlantilla,
        doc.datos
      )

      valores.map((item) => {
        if (
          compFlujoAprobacionInvisible &&
          item.clave ===
            `${compFlujoAprobacionInvisible?.componente.etiqueta}_${compFlujoAprobacionInvisible?.posicion}`
        ) {
          item.valor.valor = valorFlujoAprobacion
            ? valorFlujoAprobacion
            : item.valor.valor
        }

        if (
          !compFlujoAprobacionInvisible &&
          compFlujoAprobacion &&
          item.clave ===
            `${compFlujoAprobacion?.componente.etiqueta}_${compFlujoAprobacion?.posicion}`
        ) {
          item.valor.valor = valorFlujoAprobacion
            ? valorFlujoAprobacion
            : item.valor.valor
        }

        return item
      })
    }

    return await this.plantillaServicio.generarHTMLPlantilla(
      doc?.plantillaDoc.datosPlantilla,
      valores,
      doc.idCite !== null,
      idDocumento,
      false,
      false
    )
  }

  async verificarPermisoArchivo(
    nombreArchivo: string,
    datos: TipoParticipanteDto,
    origen: 'adjunto' | 'documento',
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string
  ) {
    let idDocumento: string | undefined

    switch (origen) {
      case 'adjunto': {
        const archivoAdjunto =
          await this.archivoAdjuntoRepositorio.buscarArchivoAdjuntoPorNombre(
            nombreArchivo
          )

        const existeArchivoFisico = await FileService.existFile(
          path.resolve(String(STORAGE_NFS_PATH_ADJUNTOS), nombreArchivo)
        )

        if (!archivoAdjunto && !existeArchivoFisico)
          throw new PreconditionFailedException('El archivo no existe.')

        if (!archivoAdjunto && existeArchivoFisico) return true

        if (!archivoAdjunto)
          throw new PreconditionFailedException('El archivo no existe.')

        idDocumento = archivoAdjunto.idDocumento
        break
      }
      case 'documento': {
        const archivoDocumento =
          await this.archivoGeneradoRepositorio.buscarArchivoPorNombre(
            nombreArchivo
          )

        if (!archivoDocumento)
          throw new PreconditionFailedException('El archivo no existe.')

        idDocumento = archivoDocumento.idDocumento
        break
      }
    }

    if (!idDocumento)
      throw new PreconditionFailedException('El documento no existe.')

    await this.verificaAccesoDocumentoServicio.verificaAccesoPorIdDocumento(
      idDocumento,
      { mensajeError: 'No tiene permisos suficientes para ver este documento' },
      usuarioAuditoria,
      participante,
      datos.realizarAccionComo
    )
  }

  async verificarExistenciaArchivoEnStorage(
    nombreArchivo: string,
    tipo: 'adjunto' | 'documento'
  ) {
    const nombreArchivoDecodificado = decodeURIComponent(nombreArchivo)

    const rutaArchivo = path.resolve(
      tipo === 'documento'
        ? String(STORAGE_NFS_PATH_DOCUMENTOS)
        : String(STORAGE_NFS_PATH_ADJUNTOS),
      `${nombreArchivoDecodificado}`
    )
    try {
      const existeArchivo = await FileService.existFile(rutaArchivo)

      if (!existeArchivo) {
        throw new NotFoundException(
          'El documento no existe en el dispositivo de almacenamiento'
        )
      }
    } catch (error) {
      this.logger.error(
        `Error al verificar la existencia del archivo: ${error.message}`
      )
      if (error instanceof NotFoundException) {
        throw error
      }

      throw new InternalServerErrorException(
        'Error al verificar la existencia del archivo'
      )
    }
  }

  /**
   * Obtenemos las revisiones del flujo de aprobación del documento para el HTML
   * @param idDocumento id del documento
   * @param tipoValidezDocumento tipo de validez del documento
   * @param cicloRevisionesDocumento ciclo de revisiones del documento
   * @param plantilla plantilla del documento
   * @param datosDocumento datos del documento
   */
  private async valorRevisionesDocumento(
    idDocumento: string,
    tipoValidezDocumento: ParamValidezLegal,
    cicloRevisionesDocumento: number | undefined,
    plantilla: DatosPlantillaDocumentoDto,
    datosDocumento: Array<{
      clave: string
      valor: DatoJSON
    }>
  ) {
    const compFlujoAprobacionInvisible = plantilla.componentes.find((comp) => {
      return (
        comp.componente.etiqueta === EtiquetaComponente.flujoAprobacionInvisible
      )
    })

    const valorFlujoAprobacionInvisible = datosDocumento.find(
      (val) =>
        val.clave ===
        `${compFlujoAprobacionInvisible?.componente.etiqueta}_${compFlujoAprobacionInvisible?.posicion}`
    )

    const compFlujoAprobacion = plantilla.componentes.find((comp) => {
      return comp.componente.etiqueta === EtiquetaComponente.flujoAprobacion
    })

    const valorFlujoAprobacion = datosDocumento.find(
      (val) =>
        val.clave ===
        `${compFlujoAprobacion?.componente.etiqueta}_${compFlujoAprobacion?.posicion}`
    )
    const respuestaFlujoAprobacion: ValorFlujoAprobacion = {
      de: [],
      via: [],
      para: [],
    }

    function procesarParticipantes(
      valorFlujoAprobacionJson: ParticipanteDocItem[],
      participantes: RevisionParticipanteDocType[],
      propietarioDoc: {
        idUsuario: string
        idCargo: string | null
      },
      respuestaFlujoAprobacion: ParticipanteDocItem[]
    ) {
      if (valorFlujoAprobacionJson) {
        for (const participante of valorFlujoAprobacionJson) {
          const revision = participantes.find(
            (part) =>
              part.participanteDoc.idUsuario === participante.idUsuario &&
              (part.participanteDoc.idCargo === null ||
                part.participanteDoc.idCargo === participante.idTipo)
          )

          respuestaFlujoAprobacion.push({
            ...participante,
            aprobacion:
              revision?.estado === EstadoRevision.APROBADO ? true : undefined,
            esPropietario:
              participante.idUsuario === propietarioDoc.idUsuario &&
              participante.idTipo === propietarioDoc.idCargo,
            tipoFirma: tipoValidezDocumento,
            firmado:
              revision?.estadoFirma === EstadoFirmaAprobDocumento.COMPLETADO,
          })
        }
      }
    }

    if (valorFlujoAprobacionInvisible || valorFlujoAprobacion) {
      const revisionesDocumento =
        await this.revisionDocServicio.obtenerRevisionesDocumento(
          idDocumento,
          cicloRevisionesDocumento
        )

      const ususuarioPropietario = revisionesDocumento.find(
        (rev) =>
          rev.participanteDoc.tipoParticipacion ===
          ParamTipoParticipacionDoc.PROPIETARIO
      )

      if (!ususuarioPropietario) {
        throw new PreconditionFailedException(
          'No se encontró al usuario propietario del documento'
        )
      }

      const participantesDE: RevisionParticipanteDocType[] = revisionesDocumento
        .filter(
          (rev) =>
            rev.participanteDoc.tipoParticipacion ===
            ParamTipoParticipacionDoc.DE
        )
        .map((rev) => ({
          id: rev.id,
          participanteDoc: {
            idUsuario: rev.participanteDoc.idUsuario,
            idCargo: rev.participanteDoc.idCargo,
          },
          estado: rev.estado as EstadoRevision,
          estadoFirma: rev.participanteDoc.firmaAprobDocumentoList.find(
            (firma) => firma.idParticipanteDoc === rev.idParticipanteDoc
          )?.estado as EstadoFirmaAprobDocumento,
        }))

      const participantesVIA: RevisionParticipanteDocType[] =
        revisionesDocumento
          .filter(
            (rev) =>
              rev.participanteDoc.tipoParticipacion ===
              ParamTipoParticipacionDoc.VIA
          )
          .map((rev) => ({
            id: rev.id,
            participanteDoc: {
              idUsuario: rev.participanteDoc.idUsuario,
              idCargo: rev.participanteDoc.idCargo,
            },
            estado: rev.estado as EstadoRevision,
            estadoFirma: rev.participanteDoc.firmaAprobDocumentoList.find(
              (firma) => firma.idParticipanteDoc === rev.idParticipanteDoc
            )?.estado as EstadoFirmaAprobDocumento,
          }))

      const participantesPARA: RevisionParticipanteDocType[] =
        revisionesDocumento
          .filter(
            (rev) =>
              rev.participanteDoc.tipoParticipacion ===
              ParamTipoParticipacionDoc.PARA
          )
          .map((rev) => ({
            id: rev.id,
            participanteDoc: {
              idUsuario: rev.participanteDoc.idUsuario,
              idCargo: rev.participanteDoc.idCargo,
            },
            estado: rev.estado as EstadoRevision,
            estadoFirma: rev.participanteDoc.firmaAprobDocumentoList.find(
              (firma) => firma.idParticipanteDoc === rev.idParticipanteDoc
            )?.estado as EstadoFirmaAprobDocumento,
          }))

      const valorFlujoAprobacionParaProcesar: ValorFlujoAprobacion =
        valorFlujoAprobacionInvisible
          ? (valorFlujoAprobacionInvisible.valor.valor as ValorFlujoAprobacion)
          : (valorFlujoAprobacion?.valor.valor as ValorFlujoAprobacion)

      if (valorFlujoAprobacionParaProcesar.de) {
        procesarParticipantes(
          valorFlujoAprobacionParaProcesar.de,
          participantesDE,
          {
            idUsuario: ususuarioPropietario?.participanteDoc.idUsuario,
            idCargo: ususuarioPropietario?.participanteDoc.idCargo,
          },
          respuestaFlujoAprobacion.de || []
        )
      }
      if (valorFlujoAprobacionParaProcesar.via) {
        procesarParticipantes(
          valorFlujoAprobacionParaProcesar.via,
          participantesVIA,
          {
            idUsuario: ususuarioPropietario?.participanteDoc.idUsuario,
            idCargo: ususuarioPropietario?.participanteDoc.idCargo,
          },
          respuestaFlujoAprobacion.via || []
        )
      }
      if (valorFlujoAprobacionParaProcesar.para) {
        procesarParticipantes(
          valorFlujoAprobacionParaProcesar.para,
          participantesPARA,
          {
            idUsuario: ususuarioPropietario?.participanteDoc.idUsuario,
            idCargo: ususuarioPropietario?.participanteDoc.idCargo,
          },
          respuestaFlujoAprobacion.para || []
        )
      }
    }

    return {
      valorFlujoAprobacion: respuestaFlujoAprobacion,
      compFlujoAprobacionInvisible,
      compFlujoAprobacion: compFlujoAprobacionInvisible
        ? undefined
        : compFlujoAprobacion,
    }
  }

  async obtenerDocumentoGeneradoPorHash(hashArchivo: string) {
    return await this.archivoGeneradoRepositorio.buscarPorHashArchivo(
      hashArchivo
    )
  }
}
