import { Injectable } from '@nestjs/common'
import wkhtmltopdf from 'wkhtmltopdf'
import { LoggerService } from '../../core/logger'
import { STORAGE_NFS_PATH_TEMPORAL } from '../constants'
import path from 'path'
import { FileService } from './file.service'
import { degrees, rgb, PDFDocument, StandardFonts } from 'pdf-lib'
import dotenv from 'dotenv'
import { OrientacionPaginaEnum } from '../../application/admin/plantillas/constant'
import { ReporteadorService } from '../../core/external-services/reporteador/reporteador.service'
import { UtilService } from './util.service'
dotenv.config()

const logger = LoggerService.getInstance()

@Injectable()
export class PdfService {
  static TIMEOUT_TO_CREATE_PDF_IN_SECONDS = Number(
    process.env.REQUEST_TIMEOUT_TO_CREATE_PDF_FILES_IN_SECONDS || '600' // valor por defecto 10 min
  )

  static async generarPDF(
    template: string,
    cabecera: string | undefined,
    footer: string | undefined,
    margins: {
      marginLeft: number
      marginRight: number
      marginTop: number
      marginBottom: number
    },
    orientacion: 'Portrait' | 'Landscape',
    nombreArchivo: string,
    pageSize?: 'A4' | 'A3' | 'A5' | 'Legal' | 'Letter' | 'Tabloid',
    rutaGuardar?: string,
    marcaDeAgua?: boolean,
    reporteadorServicio?: ReporteadorService
  ) {
    if (UtilService.reporteadorHabilitado()) {
      logger.info(`Se generará el PDF utilizando el servicio de Reporteador.`)
      if (!reporteadorServicio) throw new Error('Reporteador no instanciado')
      return await reporteadorServicio.enviarParaGenerarPDF(
        template,
        cabecera,
        footer,
        margins,
        orientacion,
        nombreArchivo,
        pageSize,
        rutaGuardar,
        marcaDeAgua
      )
    } else {
      logger.info(`Se generará el PDF desde el sistema.`)
      return await this._generarPDF(
        template,
        cabecera,
        footer,
        margins,
        orientacion,
        nombreArchivo,
        pageSize,
        rutaGuardar,
        marcaDeAgua
      )
    }
  }

  /**
   * Método que genera un documento pdf a partir de html con wkhtmltopdf
   * @param template string plantilla html
   * @param cabecera string ruta de la plantilla HTML que se usara como cabecera
   * @param footer string ruta de la plantilla HTML que se usara como pie de página
   * @param margins Margins márgenes del documento
   * @param orientacion 'portrait' | 'landscape' orientación del documento
   * @param nombreArchivo string nombre del archivo
   * @param pageSize PageSize tamaño de la hoja
   * @param rutaGuardar ruta donde se guardará el archivo
   * @param marcaDeAgua Indica si el documento debe llegar marca de agua o no
   * @returns Promise el nombre del archivo generado
   */
  private static async _generarPDF(
    template: string,
    cabecera: string | undefined,
    footer: string | undefined,
    margins: {
      marginLeft: number
      marginRight: number
      marginTop: number
      marginBottom: number
    },
    orientacion: 'Portrait' | 'Landscape',
    nombreArchivo: string,
    pageSize?: 'A4' | 'A3' | 'A5' | 'Legal' | 'Letter' | 'Tabloid',
    rutaGuardar?: string,
    marcaDeAgua?: boolean
  ) {
    const pdfTemplatePath = path.resolve(STORAGE_NFS_PATH_TEMPORAL, 'pdf')
    const rutaArchivo = rutaGuardar
      ? path.resolve(rutaGuardar, nombreArchivo)
      : path.resolve(pdfTemplatePath, nombreArchivo)

    // Aseguramos de que el directorio exista
    await FileService.createDir(pdfTemplatePath)
    const DELAY_TO_GENERATE_IN_SECONDS = 0 // para pruebas

    await new Promise<string>((resolve, reject) => {
      logger.auditInfo('pdf_service', `Generando PDF...`, { rutaArchivo })
      const t1 = Date.now()
      const alturaHeader = 4.5
      setTimeout(() => {
        wkhtmltopdf(
          template,
          {
            output: rutaArchivo,
            orientation: orientacion,
            pageSize: pageSize,
            marginLeft: `${margins.marginLeft}cm`,
            marginRight: `${margins.marginRight}cm`,
            marginTop: cabecera
              ? `${margins.marginTop + alturaHeader}cm`
              : `${margins.marginTop}cm`,
            marginBottom: `${margins.marginBottom}cm`,
            ...(cabecera && { headerHtml: cabecera }),
            ...(footer && { footerHtml: footer }),
            imageQuality: 100,
            headerSpacing: cabecera ? 8 : 0,
            footerSpacing: footer ? 8 : 0,
            enableLocalFileAccess: true,
            noStopSlowScripts: true,
            disableJavascript: true,
            runScript: ['--disable-javascript'],
            printMediaType: true,
            customHeader: [
              ['x-backendl-key', `${process.env.IMAGENES_HTML_KEY}`],
            ],
            customHeaderPropagation: true,
          },
          (err) => {
            const t2 = Date.now()
            const elapsedTime = t2 - t1
            const elapsedTimeMsg = `${elapsedTime / 1000} seg.`
            if (err) {
              logger.auditError('pdf_service', 'error', {
                elapsedTime,
                elapsedTimeMsg,
                error: err,
              })
              return reject(err)
            } else {
              logger.auditInfo('pdf_service', 'completado', {
                elapsedTime,
                elapsedTimeMsg,
              })
              return resolve(nombreArchivo)
            }
          }
        )
      }, DELAY_TO_GENERATE_IN_SECONDS * 1000)
    })

    // AGREGAR MARCA DE AGUA
    if (marcaDeAgua) {
      await PdfService.agregarMarcaAgua(
        'BORRADOR',
        rutaArchivo,
        orientacion === OrientacionPaginaEnum.LANDSCAPE
      )
    }

    return rutaArchivo
  }

  static async agregarMarcaAgua(
    texto: 'ANULADO' | 'BORRADOR',
    rutaArchivo: string,
    esLandspace: boolean
  ) {
    logger.auditInfo('pdf_service', 'Agregando marca de agua', { rutaArchivo })

    const fileBuffer = await FileService.readFileWithoutEncoding(rutaArchivo)
    if (!fileBuffer) {
      logger.auditError('pdf_service', `No se encontró el archivo`)
      return
    }

    const pdfDoc = await PDFDocument.load(fileBuffer, { updateMetadata: false })
    const esAnulado = texto === 'ANULADO'

    const cusatomFont = esAnulado
      ? await pdfDoc.embedFont(StandardFonts.HelveticaBold)
      : undefined

    const pages = pdfDoc.getPages()

    for (const page of pages) {
      const PAGE_WIDTH = page.getWidth()
      const PAGE_HEIGHT = page.getHeight()
      const FONT_SIZE = esAnulado ? 50 : 40
      const TEXT_COLOR = esAnulado ? rgb(1, 0, 0) : rgb(0.5, 0.5, 0.5)
      const OPACITY = esAnulado ? 0.5 : 0.3
      const ROTATION = degrees(45)

      const cantidadColumnas = esLandspace ? 3 : 2
      const cantidadFilas = esLandspace ? 2 : 3

      const anchoCuadroTexto = PAGE_WIDTH / cantidadColumnas
      const correccionIzq = cantidadColumnas === 2 ? 80 : 40

      const altoCuadroTexto = PAGE_HEIGHT / cantidadFilas
      const correccionInf = 40

      for (let i = 0; i < cantidadColumnas; i++) {
        for (let j = 0; j < cantidadFilas; j++) {
          page.drawText(texto, {
            x: i * anchoCuadroTexto + correccionIzq,
            y: j * altoCuadroTexto + correccionInf,
            size: FONT_SIZE,
            font: cusatomFont,
            opacity: OPACITY,
            color: TEXT_COLOR,
            rotate: ROTATION,
          })
        }
      }
    }

    const pdfBytes = await pdfDoc.save()
    await FileService.writeFile(rutaArchivo, Buffer.from(pdfBytes))

    logger.auditInfo('pdf_service', 'completado')
  }
}
