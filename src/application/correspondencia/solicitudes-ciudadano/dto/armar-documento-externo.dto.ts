import { TipoPermisosDerivacionEnum } from '../../../admin/permisos-derivacion/constant'
import {
  ParamClasificacion,
  ParamSolicitante,
} from '../../../../common/constants/parametro.enum'
import { ValorCite } from '../../../componentes/cite/types'

export class ArmarDocumentoExternoDto {
  // VENTANILLA PRESENCIAL
  compCite?: ValorCite
  cargo?: string
  solicitante?: ParamSolicitante

  // VENTANILLA FISICA
  tipoInstitucion?: string
  institucion?: string
  nombreEntidadGobBo?: string
  idGobBo?: string
  observaciones?: string

  remitente?: string
  citeReferencial?: string

  asunto: string
  correo?: string
  archivos: Array<{
    uuid: string
    nombre: string
  }>
  derivacion?: {
    idTipo: string
    tipo: TipoPermisosDerivacionEnum
    idUsuario: string | null
    cargoInterino?: boolean
  }

  clasificacion: ParamClasificacion
}
