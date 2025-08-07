import { TipoDerivacion } from '../../../correspondencia/derivaciones/dto/derivar-hoja-ruta.dto'
import { DestinatarioDerivacionDto } from '../../../correspondencia/solicitudes-ventanilla/dto/derivar-hoja-ruta.dto'
import { ParamPrioridadDerivacion } from '../../../../common/constants/parametro.enum'

export type ValorDerivacionAutomatica = {
  derivarA?: DestinatarioDerivacionItem[]
  derivacionAutomatica: boolean
}

export type ConfigDerivacionAutomaticaType = {
  requerido: boolean
}

export type DestinatarioDerivacionItem = {
  destinatario: DestinatarioDerivacionDto
  proveido: string
  otroProveido?: string
  plazoAtencion?: Date | null
  prioridad?: ParamPrioridadDerivacion | null
  idDocumentoPrincipal: string
  idUsuarioAtencion: string | null
  tipoDerivacion: TipoDerivacion
}
