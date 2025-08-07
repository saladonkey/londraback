import { Injectable, PreconditionFailedException } from '@nestjs/common'
import { BaseService } from '../../../../common/base'
import { ParamTipoPlantilla } from '../../../../common/constants/parametro.enum'
import { EstadoDocumento } from '../../documentos/constant'
import { EntityManager } from 'typeorm'
import { DatosPlantillaDocumentoDto } from '../../documentos/dto'
import {
  DatoJSON,
  OrientacionPaginaEnum,
} from '../../../admin/plantillas/constant'
import { EtiquetaComponente } from '../../../componentes'
import { DocumentoService } from '../../documentos/service'
import {
  ConfiguracionComponenteAnulacionDocumento,
  EstadosParaAnularDocumento,
  ValorComponenteAnulacionDocumento,
} from '../../../componentes/anulacion-documento/types'
import dayjs from 'dayjs'
import path from 'path'
import { GestorCiteService } from '../../gestor-cites/service'
import { PdfService } from '../../../../common/lib/pdf.service'
import { STORAGE_NFS_PATH_DOCUMENTOS } from '../../../../common/constants'

@Injectable()
export class FlujoAnulacionDocumentoService extends BaseService {
  constructor(
    private documentoServicio: DocumentoService,
    private gestorCiteServicio: GestorCiteService
  ) {
    super()
  }

  async anularDocumento(
    tipoPlantilla: ParamTipoPlantilla,
    documentoTipoAnulacion: {
      id: string
      idPropietarioDocumento: string
      datosPlantilla: DatosPlantillaDocumentoDto
      datosDocumento: { clave: string; valor: DatoJSON }[]
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const documentosAnular = this.verificarValorAnulacionDocumento(
      tipoPlantilla,
      documentoTipoAnulacion
    )

    const nombreArchivosAnular: {
      nombreArchivo: string
      orientacion: string
    }[] = []

    for (const documento of documentosAnular) {
      const documentoAnular = await this.documentoServicio.obtenerPorId(
        documento.idDocumento,
        transaction
      )

      if (
        !documentoAnular ||
        !EstadosParaAnularDocumento.includes(
          documentoAnular?.estado as EstadoDocumento
        )
      ) {
        throw new PreconditionFailedException(
          `El documento con cite ${documento.cite} no se puede anular debido a que no existe o no contiene un estado valido.`
        )
      }

      await this.documentoServicio.actualizarDocumento(
        documento.idDocumento,
        {
          estado: EstadoDocumento.ANULADO,
          fechaAnulacion: dayjs().toDate(),
          idUsuarioAnulacion: documentoTipoAnulacion.idPropietarioDocumento,
          idDocumentoAnulacion: documentoTipoAnulacion.id,
        },
        usuarioAuditoria,
        transaction
      )

      await this.gestorCiteServicio.anularCite(
        documentoAnular.cite.id,
        usuarioAuditoria,
        transaction
      )

      // AGREGAMOS LOS DOCUMENTOS A ANULAR PARA EVITAR LA TRANSACCIÓN
      if (!documentoAnular.archivoGenerado?.nombreFisico) continue
      nombreArchivosAnular.push({
        nombreArchivo: documentoAnular.archivoGenerado?.nombreFisico || '',
        orientacion:
          documentoAnular.plantillaDoc.datosPlantilla.configPagina
            ?.orientacion || OrientacionPaginaEnum.PORTRAIT,
      })
    }

    for (const archivo of nombreArchivosAnular) {
      // GENERAMOS EL DOCUMENTO CON UNA MARCA DE AGUA
      await PdfService.agregarMarcaAgua(
        'ANULADO',
        path.resolve(STORAGE_NFS_PATH_DOCUMENTOS, archivo.nombreArchivo),
        archivo.orientacion === OrientacionPaginaEnum.LANDSCAPE
      )
    }
  }

  private verificarValorAnulacionDocumento(
    tipoPlantilla: ParamTipoPlantilla,
    documento: {
      datosPlantilla: DatosPlantillaDocumentoDto
      datosDocumento: { clave: string; valor: DatoJSON }[]
    }
  ) {
    if (tipoPlantilla !== ParamTipoPlantilla.ANULACION) {
      throw new PreconditionFailedException(
        `El documento no es de tipo ${ParamTipoPlantilla.ANULACION}.`
      )
    }

    const componenteAnulacion = documento.datosPlantilla.componentes.find(
      (c) => c.componente.etiqueta === EtiquetaComponente.anulacionDocumento
    )

    if (!componenteAnulacion) {
      throw new PreconditionFailedException(
        'El documento no tiene el componente de anulación.'
      )
    }

    const valorComponenteAnulacion = documento.datosDocumento.find(
      (d) =>
        d.clave ===
        `${componenteAnulacion.componente.etiqueta}_${componenteAnulacion.posicion}`
    )

    if (!valorComponenteAnulacion) {
      throw new PreconditionFailedException(
        'El documento no tiene el valor del componente de anulación.'
      )
    }

    const itemsComponenteAnulacion: ValorComponenteAnulacionDocumento =
      valorComponenteAnulacion.valor.valor as ValorComponenteAnulacionDocumento

    if (itemsComponenteAnulacion.items.length === 0) {
      throw new PreconditionFailedException(
        'No se ha seleccionado ningún documento para anular.'
      )
    }

    if (
      !(componenteAnulacion.config as ConfiguracionComponenteAnulacionDocumento)
        .multiple &&
      itemsComponenteAnulacion.items.length > 1
    ) {
      throw new PreconditionFailedException(
        'Solo se puede anular un documento a la vez.'
      )
    }

    return itemsComponenteAnulacion.items
  }
}
