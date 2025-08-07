import { Injectable, PreconditionFailedException } from '@nestjs/common'
import { BaseService } from '../../../common/base'
import { ContenidoHTMLConfig } from './types'
import { sanitizarTexto } from '../../../common/lib/sanitizarHTML.service'
import { UtilService } from '../../../common/lib/util.service'
import { FileService } from '../../../common/lib/file.service'
import {
  STORAGE_NFS_PATH_IMAGE_HTML,
  STORAGE_NFS_PATH_TEMPORAL,
} from 'src/common/constants'
import path from 'path'

@Injectable()
export class ContenidoHtmlService extends BaseService {
  constructor() {
    super()
  }

  async armarContenidoHtml(
    config: ContenidoHTMLConfig,
    valor: string,
    nombreComponente: string,
    verificarValoresRequeridos: boolean,
    datosAnteriores?: string
  ) {
    if (verificarValoresRequeridos && !valor && config.requerido) {
      throw new PreconditionFailedException(
        `El ${nombreComponente} ${config.titulo ? 'con titulo ' + config.titulo : ''} es requerido`
      )
    }

    const htmlSanitizado = sanitizarTexto(valor)

    const { html } = await this.procesarImagenesDeOtrosDominios(htmlSanitizado)

    const {
      nuevasImagenes,
      imagenesEliminar,
      newDataModificado,
      imagesInContent,
    } = UtilService.obtenerImagenesEliminadasHTML(datosAnteriores || '', html)

    return {
      html: newDataModificado,
      nuevasImagenes,
      imagesInContent,
      imagenesEliminar,
    }
  }

  async procesarImagenesHTML(
    imagenesEliminar: string[],
    imagenesNuevas: string[],
    eliminarImagenes: boolean = true
  ) {
    const obtenerExtension = (nombreArchivo: string) => {
      const extension = path.extname(nombreArchivo)
      return extension.slice(1)
    }

    for (const arch of imagenesNuevas) {
      const extension = obtenerExtension(arch)
      await this.moverImagen({
        tipo: extension,
        uuid: arch,
      })
    }

    if (imagenesEliminar.length > 0 && eliminarImagenes) {
      for (const archivoItem of imagenesEliminar) {
        const extension = obtenerExtension(archivoItem)
        await this.eliminarImagen({
          tipo: extension,
          uuid: archivoItem,
        })
      }
    }
  }

  /**
   * Procesa imágenes de otros dominios en un HTML, las descarga y reemplaza sus URLs.
   * @param {string} html - El HTML que contiene las imágenes.
   * @param {Object} options - Opciones de configuración.
   * @param {string} options.storagePath - Ruta de almacenamiento. Por defecto: STORAGE_NFS_PATH_TEMPORAL.
   * @param {string} options.storageType - Tipo de almacenamiento para las URLs generadas. Por defecto: 'temporal'.
   * @param {number} options.timeout - Tiempo máximo para descargar cada imagen en ms. Por defecto: 20000 (20s).
   * @param {boolean} options.skipExisting - Si se deben omitir las imágenes que ya existen. Por defecto: true.
   */
  async procesarImagenesDeOtrosDominios(
    html: string,
    options: {
      storagePath?: string
      storageType?: string
      timeout?: number
      skipExisting?: boolean
    } = {}
  ): Promise<{
    html: string
    imagenesEncontradas: Array<{ uuid: string; url: string }>
  }> {
    if (process.env.DESCARGAR_IMAGENES_EXTERNAS_HTML === 'false') {
      this.logger.warn('La descarga de imágenes externas está deshabilitada')
      return {
        html,
        imagenesEncontradas: [],
      }
    }

    if (
      html.length === 0 ||
      html.trim().length === 0 ||
      typeof html !== 'string'
    ) {
      this.logger.debug(
        'El HTML proporcionado está vacío para imágenes externas'
      )
      return {
        html,
        imagenesEncontradas: [],
      }
    }

    const {
      storagePath = STORAGE_NFS_PATH_TEMPORAL,
      storageType = 'temporal',
      timeout = 20000,
      skipExisting = true,
    } = options

    const imagenesEncontradas: Array<{
      uuid: string
      url: string
    }> = []
    let htmlModificado = html

    try {
      const regex = /<img[^>]*\s+src=["']([^"']+)["'][^>]*>/gi

      // Map para evitar procesar la misma imagen múltiples veces
      const imagenesUnicas = new Map<string, string>()

      let match: RegExpExecArray | null = null
      while ((match = regex.exec(html)) !== null) {
        const urlImagen = match[1]

        // Verificar si ya procesamos esta imagen
        if (imagenesUnicas.has(urlImagen)) {
          continue
        }

        if (
          !urlImagen ||
          urlImagen.includes(String(process.env.URL_BACKEND)) ||
          !urlImagen.startsWith('http')
        ) {
          continue
        }

        try {
          this.logger.info('Procesando imagen externa', { urlImagen })

          const { nuevoNombreArchivo } = await FileService.downloadFile(
            urlImagen,
            storagePath,
            timeout,
            {
              overwrite: !skipExisting,
            }
          )

          imagenesEncontradas.push({
            uuid: nuevoNombreArchivo,
            url: urlImagen,
          })

          // Reemplazar URL en el HTML
          const newUrl =
            nuevoNombreArchivo?.length > 0
              ? FileService.getUrlCompleta(nuevoNombreArchivo, storageType)
              : ''

          if (!newUrl || newUrl.length === 0) {
            htmlModificado = htmlModificado.replace(
              new RegExp(this.escapeRegExp(urlImagen), 'g'),
              `" alt="No se pudo cargar la imagen. Se recomienda descargarla y subirla desde su equipo."`
            )
          } else {
            htmlModificado = htmlModificado.replace(
              new RegExp(this.escapeRegExp(urlImagen), 'g'),
              newUrl
            )
          }

          this.logger.info('Imagen reemplazada correctamente', {
            original: urlImagen,
            nueva: newUrl,
          })

          imagenesUnicas.set(urlImagen, newUrl)
        } catch (err) {
          this.logger.error('Error al procesar imagen', {
            urlImagen,
            error: err,
          })
        }
      }

      return {
        html: htmlModificado,
        imagenesEncontradas,
      }
    } catch (error) {
      this.logger.error('Error al procesar imágenes externas', { error })
      throw new Error(
        `Error al procesar imágenes externas. Se recomienda descargar las imágenes en su equipo y subirlas`
      )
    }
  }

  /**
   * Escapa caracteres especiales para usar en expresiones regulares
   * @param {string} string - Cadena a escapar
   * @returns {string} Cadena escapada
   */
  private escapeRegExp(string: string): string {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  }

  private async moverImagen(archivo: { tipo: string; uuid: string }) {
    const existeCarpeta = await FileService.existDirectory(
      path.resolve(String(STORAGE_NFS_PATH_IMAGE_HTML))
    )
    if (!existeCarpeta) {
      await FileService.createDir(
        path.resolve(String(STORAGE_NFS_PATH_IMAGE_HTML))
      )
    }

    const existeArchAdjunto = await FileService.existFile(
      path.resolve(
        String(STORAGE_NFS_PATH_TEMPORAL),
        archivo.tipo,
        archivo.uuid
      )
    )

    if (!existeArchAdjunto) return

    const rutaOrigen = path.resolve(
      String(STORAGE_NFS_PATH_TEMPORAL),
      archivo.tipo,
      archivo.uuid
    )

    const rutaDestino = path.resolve(
      String(STORAGE_NFS_PATH_IMAGE_HTML),
      archivo.uuid
    )

    try {
      await FileService.rename(rutaOrigen, rutaDestino)
    } catch (err) {
      throw new PreconditionFailedException(
        'Ocurrió un error al guardar el archivo adjunto',
        { cause: err.toString() }
      )
    }
  }

  private async eliminarImagen(archivoItem: { tipo: string; uuid: string }) {
    const existeArchAdjunto = await FileService.existFile(
      path.resolve(String(STORAGE_NFS_PATH_IMAGE_HTML), archivoItem.uuid)
    )
    if (!existeArchAdjunto) return

    const rutaStorage = path.resolve(
      String(STORAGE_NFS_PATH_IMAGE_HTML),
      `${archivoItem.uuid}`
    )
    await FileService.removeFile(rutaStorage).catch((err) =>
      this.logger.error(err)
    )
  }
}
