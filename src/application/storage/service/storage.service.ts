import { BaseService } from '../../../common/base'
import { RespuestaCrearArchivoDto, SubirArchivosDto } from '../dto'
import path, { extname } from 'path'
import { FileService } from '../../../common/lib/file.service'
import { verificarArchivos } from '../utils/subir-archivo.utils'
import { STORAGE_NFS_PATH_TEMPORAL } from '../../../common/constants'
import { UploadExtension } from '../constant'
import { OrigenUploadFile } from '../dto/subir-archivos.dto'
import { Injectable, PreconditionFailedException } from '@nestjs/common'
import { StorageRepository } from '../reposittory/storage.repository'
import { EtiquetaComponente } from 'src/application/componentes'

@Injectable()
export class StorageService extends BaseService {
  constructor(private storageRepositorio: StorageRepository) {
    super()
  }

  async subirArchivos(
    archivos: Array<Express.Multer.File>,
    datos: SubirArchivosDto,
    rolAuditoria: string,
    tipo: UploadExtension
  ) {
    let configDocumento: {
      cantidad: number
      tamanioMaximoBytes: number
    } | null = null

    if (datos.documento && datos.origen === OrigenUploadFile.FUNCIONARIO) {
      configDocumento = await this.obtenerConfigDocumento(datos.documento)
    }

    if (
      !configDocumento &&
      datos.plantilla &&
      datos.origen === OrigenUploadFile.FUNCIONARIO
    ) {
      configDocumento = await this.obtenerConfigPlantilla(datos.plantilla)
    }

    await verificarArchivos(
      archivos,
      datos.origen,
      tipo,
      true,
      configDocumento,
      rolAuditoria
    )

    const respuesta: RespuestaCrearArchivoDto[] = []

    for (const archivo of archivos) {
      const tamanioTexto = (archivo.size / 1024 / 1024).toFixed(2) + 'MB'

      const respuestaCrearArchivo = new RespuestaCrearArchivoDto()
      respuestaCrearArchivo.nombreOriginal = archivo.originalname
      respuestaCrearArchivo.uuid = archivo.filename
      respuestaCrearArchivo.transactionId = datos.transactionId
      respuestaCrearArchivo.tipo = archivo.filename.split('.')[1] as any
      respuestaCrearArchivo.tamanioBytes = archivo.size
      respuestaCrearArchivo.tamanioTexto = tamanioTexto
      respuestaCrearArchivo.url = FileService.getUrlCompleta(
        archivo.filename,
        'temporal'
      )
      respuesta.push(respuestaCrearArchivo)
    }

    return respuesta
  }

  async eliminarArchivo(nombreArchivo: string) {
    const uuid = nombreArchivo.split('.')[0]

    const rutaExtension = extname(nombreArchivo).split('.')
    const rutaStorage = path.resolve(
      String(STORAGE_NFS_PATH_TEMPORAL),
      `${rutaExtension[1]}/${nombreArchivo}`
    )
    await FileService.removeFile(rutaStorage).catch((err) =>
      this.logger.error(err)
    )

    return uuid
  }

  /**
   * Obtenemos la configuración de adjuntos que tiene una plantilla del documento
   * @param idDocumento  id del documento
   * @returns configuración de adjuntos
   */
  private async obtenerConfigDocumento(idDocumento: string) {
    const documento =
      await this.storageRepositorio.buscarVersionPlantillaPorIdDocumento(
        idDocumento
      )

    if (!documento) {
      throw new PreconditionFailedException(
        'El documento al que intenta subir archivos no existe o no contiene un estado valido'
      )
    }

    const componenteAdjuntos =
      documento.plantillaDoc.datosPlantilla.componentes.find(
        (componente) =>
          componente.componente.etiqueta === EtiquetaComponente.archivoAdjunto
      )

    if (!componenteAdjuntos) {
      throw new PreconditionFailedException(
        'El documento al que intenta subir archivos no contiene un componente de archivo adjunto'
      )
    }

    if (!componenteAdjuntos.config) return null

    return {
      cantidad: componenteAdjuntos.config['cantidad'],
      tamanioMaximoBytes: componenteAdjuntos.config['tamanioMaximoBytes'],
    }
  }

  /**
   * Obtenemos la configuración de adjuntos que tiene una plantilla
   * @param idPlantilla
   * @returns configuración de archivos adjuntos por plantilla
   */
  private async obtenerConfigPlantilla(idPlantilla: string) {
    // buscamos la plantilla con la version mas reciente
    const plantilla =
      await this.storageRepositorio.buscarUltimaVersionPlantilla(idPlantilla)

    if (!plantilla) {
      throw new PreconditionFailedException(
        'La plantilla a la que intenta subir archivos no existe'
      )
    }

    const componenteAdjuntos = plantilla.datosPlantilla.componentes.find(
      (componente) =>
        componente.componente.etiqueta === EtiquetaComponente.archivoAdjunto
    )

    if (!componenteAdjuntos) {
      throw new PreconditionFailedException(
        'La plantilla a la que intenta subir archivos no contiene un componente de archivo adjunto'
      )
    }

    if (!componenteAdjuntos.config) return null

    return {
      cantidad: componenteAdjuntos.config['cantidad'],
      tamanioMaximoBytes: componenteAdjuntos.config['tamanioMaximoBytes'],
    }
  }
}
