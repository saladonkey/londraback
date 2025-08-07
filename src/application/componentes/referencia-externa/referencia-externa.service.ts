import { Inject, Injectable } from '@nestjs/common'
import { BaseService } from '../../../common/base'
import { DocumentoRepository } from '../../correspondencia/documentos/repository'
import {
  FiltroListaReferenciasDocumentoExternoDto,
  ListaReferenciasDocumentoExternoDto,
} from './dto'
import { EstadoDocumento } from '../../correspondencia/documentos/constant'
import { PlantillasService } from '../../../core/external-services/plantillas/plantillas.service'

import dotenv from 'dotenv'
import { SistemasExternosEnum } from '../../../common/constants'
import { armarIdDocumentoExterno } from './utilitarios'
dotenv.config()

@Injectable()
export class ReferenciaExternaService extends BaseService {
  constructor(
    @Inject(DocumentoRepository)
    private documentoRepository: DocumentoRepository,
    private plantillasServicio: PlantillasService
  ) {
    super()
  }

  async listarDocumentos(
    filtroBusqueda: FiltroListaReferenciasDocumentoExternoDto
  ) {
    filtroBusqueda.estados = [EstadoDocumento.REVISADO, EstadoDocumento.FIRMADO]

    const [rows, count] =
      await this.documentoRepository.listarReferenciasDocumentos(filtroBusqueda)

    // PARA ESTE CASO RETORNAMOS EL TOTAL DE DOCUMENTOS EN LONDRA CON EL TOTAL DE DOCUMENTOS EN PLANTILLAS
    if (filtroBusqueda.cites && filtroBusqueda.cites.length > 0) {
      const docsExternos: ListaReferenciasDocumentoExternoDto[] = []

      for (const cite of filtroBusqueda.cites) {
        const docExterno = await this.plantillasServicio.buscarDocumento({
          cite,
        })
        if (docExterno) {
          docsExternos.push({
            idDocumento: armarIdDocumentoExterno(
              docExterno.id,
              SistemasExternosEnum.PLANTILLAS
            ),
            cite: docExterno.cite,
            asunto: docExterno.asunto,
          })
        }
      }

      const resultadosLondra =
        rows?.map((item) => ({
          idDocumento: item.id,
          cite: item.cite?.cite,
          asunto: item.resumen.asunto,
        })) || []
      docsExternos.push(...resultadosLondra)
      docsExternos.sort((a, b) => a.cite.localeCompare(b.cite))

      return [docsExternos, docsExternos.length] as [
        ListaReferenciasDocumentoExternoDto[],
        number,
      ]
    }

    if (count === 0 && PlantillasService.estaHabilitado()) {
      const docExterno = filtroBusqueda.filtro
        ? await this.plantillasServicio.buscarDocumento({
            cite: filtroBusqueda.filtro,
          })
        : null
      const resultado: ListaReferenciasDocumentoExternoDto[] = docExterno
        ? [
            {
              idDocumento: armarIdDocumentoExterno(
                docExterno.id,
                SistemasExternosEnum.PLANTILLAS
              ),
              cite: docExterno.cite,
              asunto: docExterno.asunto,
            },
          ]
        : []

      return [resultado, resultado.length] as [
        ListaReferenciasDocumentoExternoDto[],
        number,
      ]
    }

    const resultado: ListaReferenciasDocumentoExternoDto[] = rows.map(
      (item) => ({
        idDocumento: item.id,
        cite: item.cite?.cite,
        asunto: item.resumen.asunto,
      })
    )

    const respuestaPaginada: [ListaReferenciasDocumentoExternoDto[], number] = [
      resultado,
      count,
    ]

    return respuestaPaginada
  }
}
