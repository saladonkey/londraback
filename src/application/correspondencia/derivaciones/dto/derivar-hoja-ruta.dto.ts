import { ParamPrioridadDerivacion } from '../../../../common/constants/parametro.enum'
import { DestinatarioDerivacionDto } from '../../solicitudes-ventanilla/dto/derivar-hoja-ruta.dto'

export enum TipoDerivacion {
  ORIGINAL = 'ORIGINAL',
  COPIA = 'COPIA',
}
export class DerivacionesHojaRutaDto {
  destinatario: DestinatarioDerivacionDto
  proveido: string
  otroProveido?: string
  plazoAtencion?: Date | null
  prioridad?: ParamPrioridadDerivacion | null
  idDocumentoPrincipal?: string
  idUsuarioAtencion: string | null
  tipoDerivacion: TipoDerivacion
}
