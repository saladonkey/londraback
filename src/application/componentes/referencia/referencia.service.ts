import { Inject, Injectable } from '@nestjs/common'
import { BaseService } from '../../../common/base'
import { DocumentoRepository } from '../../correspondencia/documentos/repository'
import {
  FiltroListaReferenciasDocumentoDto,
  ListaReferenciasDocumentoDto,
} from './dto'
import { EstadoDocumento } from '../../correspondencia/documentos/constant'

@Injectable()
export class ReferenciaService extends BaseService {
  constructor(
    @Inject(DocumentoRepository)
    private documentoRepository: DocumentoRepository
  ) {
    super()
  }

  async listarDocumentos(filtroBusqueda: FiltroListaReferenciasDocumentoDto) {
    filtroBusqueda.estados = [EstadoDocumento.REVISADO, EstadoDocumento.FIRMADO]

    const [rows, count] =
      await this.documentoRepository.listarReferenciasDocumentos(filtroBusqueda)

    const resultado: ListaReferenciasDocumentoDto[] = rows.map((item) => ({
      idDocumento: item.id,
      cite: item.cite?.cite,
      asunto: item.resumen.asunto,
    }))

    const respuestaPaginada: [ListaReferenciasDocumentoDto[], number] = [
      resultado,
      count,
    ]

    return respuestaPaginada
  }
}
