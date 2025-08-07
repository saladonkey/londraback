import { ParamSolicitante } from '../../../../common/constants/parametro.enum'
import { UploadExtension } from '../../../storage/constant'

export class RespuestaSolicitudDto {
  tipoPersona: ParamSolicitante

  tipoInstitucion?: string
  institucion?: string
  idGobBo?: string
  asunto: string
  correo?: string
  observaciones?: string
  remitente?: string
  cargo: string
  citeReferencial: string
  archivoPrincipal?: {
    nombre: string
    url: string
  }

  adjuntos: Array<{
    id: string
    uploaded: boolean
    nombreOriginal: string
    nombreUUID: string
    tamanioBytes: number
    tipo: UploadExtension
    url: string
  }>

  estado: string
}
