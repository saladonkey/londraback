import { ParamTipoParticipanteHR } from '../../../../common/constants/parametro.enum'
import { Derivacion } from '../entity'

export class CrearDerivacionInicialDto {
  proveido: string
  tiempoEstimadoAtencion: Date | null
  idHojaRuta: string
  idDocumentoPrincipal: string

  tipoParticipante: ParamTipoParticipanteHR
  idTipoParticipante: string
  participanteInterino?: boolean | null

  rutaPadre?: Derivacion
}
