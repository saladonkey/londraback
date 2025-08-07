import { ParamTipoParticipanteHR } from '../../../../common/constants/parametro.enum'

export class FiltroActualizarBandejaHrDto {
  idHojaRuta: string
  idUsuario: string | null
  idTipoParticipante: string
  tipoParticipante: ParamTipoParticipanteHR
  participanteInterino?: boolean | null
}
