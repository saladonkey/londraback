import { Inject, Injectable } from '@nestjs/common'
import { BaseService } from '../../../common/base'
import {
  FiltroListaReferenciasDocumentoDto,
  ListaReferenciasDocumentoDto,
} from '../referencia/dto'
import { DocumentoRepository } from '../../correspondencia/documentos/repository'
import { EstadoDocumento } from '../../correspondencia/documentos/constant'

@Injectable()
export class AnulacionDocumentoService extends BaseService {
  constructor(
    @Inject(DocumentoRepository)
    private documentoRepository: DocumentoRepository
  ) {
    super()
  }

  async listarDocumentosAnulacion(
    filtroBusqueda: FiltroListaReferenciasDocumentoDto
  ) {
    filtroBusqueda.estados = [EstadoDocumento.REVISADO, EstadoDocumento.FIRMADO]

    const documentoReferencias =
      await this.documentoRepository.listarReferenciasDocumentos(filtroBusqueda)

    const resultado: ListaReferenciasDocumentoDto[] =
      documentoReferencias[0].map((item) => ({
        idDocumento: item.id,
        cite: item.cite?.cite,
        asunto: item.resumen.asunto,
      }))

    const respuestaPaginada: [ListaReferenciasDocumentoDto[], number] = [
      resultado,
      documentoReferencias[1],
    ]

    return respuestaPaginada
  }
}
