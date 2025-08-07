import { BaseService } from '../../../../common/base'
import { Injectable, PreconditionFailedException } from '@nestjs/common'
import { ReferenciaDocExternoService } from '../../documentos/service'
import {
  DatosBuscarDocumentoType,
  DatosObtenerDocumentoType,
} from '../../../../core/external-services/plantillas/types'
import { PlantillasService } from '../../../../core/external-services/plantillas/plantillas.service'

@Injectable()
export class DocumentoExternoService extends BaseService {
  constructor(
    private referenciaDocExternoServicio: ReferenciaDocExternoService,
    private plantillasServicio: PlantillasService
  ) {
    super()
  }

  async obtenerInfoDocumentoExterno(
    idDocumento: string,
    citeExterno: string | undefined,
    ciAuditoria: string
  ): Promise<{
    id: string
    datosConsulta?: DatosBuscarDocumentoType
    datosDocumento?: {
      docInfo: DatosObtenerDocumentoType | null
      error?: string
    }
  }> {
    const { datosConsulta, datosDocumento } =
      await this.referenciaDocExternoServicio.obtenerDocumento(
        idDocumento,
        citeExterno,
        ciAuditoria
      )

    if (datosDocumento.error) {
      throw new PreconditionFailedException(datosDocumento.error)
    }
    if (!datosDocumento) throw new Error('Info doc no disponible')
    if (!datosDocumento.docInfo) throw new Error('Info doc no disponible')

    return {
      id: idDocumento,
      datosConsulta: datosConsulta,
      datosDocumento: datosDocumento,
    }
  }

  async obtenerInfoAdjuntoExterno(idAdjunto: string, ciAuditoria: string) {
    const { base64, error } =
      await this.plantillasServicio.obtenerArchivoAdjunto(
        idAdjunto,
        ciAuditoria
      )

    if (error) {
      throw new PreconditionFailedException(error)
    }

    return {
      base64,
    }
  }
}
