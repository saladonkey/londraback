import { ParamTipoParticipacionDoc } from '../../../../common/constants/parametro.enum'

export class ListaParticipantesDto {
  id: string
  tipoParticipacion: ParamTipoParticipacionDoc
  idUsuario: string
  ordenParticipacion: number
  idCargo: string | null
  participanteInterino?: boolean | null
}
