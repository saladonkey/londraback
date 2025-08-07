import {
  ParamBandeja,
  ParamTipoParticipacionDoc,
} from '../../../../common/constants/parametro.enum'

export class CrearParticipanteDocDto {
  tipoParticipacion: ParamTipoParticipacionDoc
  ordenParticipacion: number
  idUsuario: string
  idCargo: string | null
  participanteInterino?: boolean | null
  idDocumento: string
  bandeja: ParamBandeja
}
