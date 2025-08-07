import { Injectable, PreconditionFailedException } from '@nestjs/common'
import { BaseService } from '../../../common/base'
import { longitudMinimaTextoHTML, TextoHTMLConfig } from './types'
import { sanitizarTexto } from '../../../common/lib/sanitizarHTML.service'
import { UtilService } from '../../../common/lib/util.service'

@Injectable()
export class TextoHtmlService extends BaseService {
  constructor() {
    super()
  }

  armarTextoHtml(
    config: TextoHTMLConfig,
    valor: string,
    valorAntiguo: string,
    verificarValoresRequeridos: boolean
  ): {
    valorComponente: string
    imagenesAEliminar: string[]
    imagenesEnContenido: string[]
    nuevasImagenesGuardar: string[]
  } {
    if (
      verificarValoresRequeridos &&
      config.requerido &&
      (!valor ||
        valor.trim().length <= longitudMinimaTextoHTML ||
        valor.trim().length === 0)
    ) {
      throw new PreconditionFailedException('El texto html es requerido')
    }

    let valorComponente: string

    const imagenesAEliminar: string[] = []
    const nuevasImagenesGuardar: string[] = []
    const imagenesEnContenidoComponente: string[] = []
    if (!config.editable) {
      valorComponente = config.texto
    } else {
      const htmlBaseComponente = config.texto
      const imageBaseHTML =
        this.obtenerImagenesContenidoBase(htmlBaseComponente)

      const textoSanitizado = sanitizarTexto(valor)

      const {
        nuevasImagenes,
        imagenesEliminar,
        newDataModificado,
        imagesInContent,
      } = UtilService.obtenerImagenesEliminadasHTML(
        valorAntiguo || '',
        textoSanitizado
      )

      const imagenesEliminarFiltradas = imagenesEliminar.filter(
        (imagen) => !imageBaseHTML.includes(imagen)
      )

      imagenesAEliminar.push(...imagenesEliminarFiltradas)
      nuevasImagenesGuardar.push(...nuevasImagenes)

      if (imagesInContent && imagesInContent?.length > 0) {
        imagenesEnContenidoComponente.push(...imagesInContent)
      }

      valorComponente = newDataModificado
    }

    return {
      valorComponente,
      imagenesAEliminar,
      nuevasImagenesGuardar,
      imagenesEnContenido: imagenesEnContenidoComponente,
    }
  }

  private obtenerImagenesContenidoBase(htmlBaseComponente: string) {
    const imagenes: string[] = []
    const imageRegex =
      /<img[^>]+src="([^">]+)"|<figure[^>]*>.*?<img[^>]+src="([^">]+)".*?<\/figure>/g
    let match

    while ((match = imageRegex.exec(htmlBaseComponente))) {
      const src = match[1] || match[2]
      imagenes.push(src)
    }
    return imagenes.map((img) => img.split('/').pop())
  }
}
