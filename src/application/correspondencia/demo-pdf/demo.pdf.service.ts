import { Injectable } from '@nestjs/common'
import { BaseService } from '../../../common/base'
import { CrearPDFDemo } from './dto'
import ejs from 'ejs'
import { PdfService } from '../../../common/lib/pdf.service'
import { STORAGE_NFS_PATH_TEMPORAL } from '../../../common/constants'
import path from 'path'
import { FileService } from '../../../common/lib/file.service'
import { OrientacionPaginaEnum } from '../../admin/plantillas/constant'
import { v4 as uuid } from 'uuid'
import { ReporteadorService } from '../../../core/external-services/reporteador/reporteador.service'
@Injectable()
export class DemoPDFService extends BaseService {
  constructor(private reporteadorServicio: ReporteadorService) {
    super()
  }

  async generarPDF(datos: CrearPDFDemo, usuarioAuditoria: string) {
    this.logger.info(`Usuario ${usuarioAuditoria} => Generando PDF DEMO`, datos)

    const rutaTemplate = path.resolve(__dirname, './utils')
    const rutaPDF = path.resolve(STORAGE_NFS_PATH_TEMPORAL, 'demo')

    const existDirectory = await FileService.existDirectory(rutaPDF)
    if (!existDirectory) {
      await FileService.createDir(rutaPDF)
    }

    const timestamp = new Date().toISOString().replace(/:/g, '-')

    const [headerProcess, footerProcess] = await Promise.all([
      this.procesarFooterHeader(
        datos,
        rutaTemplate,
        rutaPDF,
        timestamp,
        'header'
      ),
      this.procesarFooterHeader(
        datos,
        rutaTemplate,
        rutaPDF,
        timestamp,
        'footer'
      ),
    ])

    // Generar contenido principal
    const ejsTemplate = await FileService.readFile(
      path.resolve(rutaTemplate, 'datos.ejs'),
      'utf8'
    )
    const HTML = await ejs.render(ejsTemplate, { datos: datos.datos })

    // Configuración de opciones PDF
    const options = {
      margin: {
        marginTop: datos.margins?.marginTop || datos.header ? 5 : 2,
        marginBottom: datos.margins?.marginBottom || datos.footer ? 5 : 2,
        marginLeft: datos.margins?.marginLeft || 2,
        marginRight: datos.margins?.marginRight || 2,
      },
      pageSize: datos.pageSize ?? 'A4',
      orientacion: datos.orientacion ?? OrientacionPaginaEnum.PORTRAIT,
      ruta: rutaPDF,
    }

    const rutaCompletaPdf = await PdfService.generarPDF(
      HTML,
      headerProcess.ruta,
      footerProcess.ruta,
      options.margin,
      options.orientacion,
      `${uuid()}.pdf`,
      options.pageSize,
      options.ruta,
      true,
      this.reporteadorServicio
    )

    await this.limpiarArchivos(
      rutaCompletaPdf,
      headerProcess.ruta,
      footerProcess.ruta
    )
    return path.resolve(rutaCompletaPdf)
  }

  private async procesarFooterHeader(
    datos: CrearPDFDemo,
    rutaTemplate: string,
    rutaPDF: string,
    timestamp: string,
    tipo: 'header' | 'footer'
  ) {
    if (tipo === 'header' && !datos.header) return { rutaHeader: undefined }
    if (tipo === 'footer' && !datos.footer) return { HTMLFooter: undefined }

    const ejsTemplate = await FileService.readFile(
      path.resolve(
        rutaTemplate,
        tipo === 'header' ? 'header.ejs' : 'footer.ejs'
      ),
      'utf8'
    )
    const htmlContent = await ejs.render(ejsTemplate, {
      [tipo]: tipo === 'header' ? datos.header : datos.footer,
    })

    const nameFile = `${tipo}-${timestamp}.html`
    const ruta = path.resolve(rutaPDF, nameFile)
    await FileService.writeFile(ruta, htmlContent)

    return { ruta }
  }

  private async limpiarArchivos(
    rutaPDF: string,
    rutaHeader?: string,
    rutaFooter?: string
  ) {
    const readFile = path.resolve(rutaPDF)
    const pdfBuffer = await FileService.readFile(readFile)

    if (!pdfBuffer) {
      throw new Error('Error al generar el PDF')
    }

    // Limpieza de archivos temporales
    await Promise.all([
      rutaHeader ? FileService.removeFile(rutaHeader) : Promise.resolve(true),
      rutaFooter ? FileService.removeFile(rutaFooter) : Promise.resolve(true),
    ])

    return pdfBuffer
  }
}
