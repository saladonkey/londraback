import {
  ParamBandeja,
  ParamTipoParticipanteHR,
} from '../../../../common/constants/parametro.enum'
import { ParticipanteDerivacionJSON, TareasHojaRutaType } from '../types'

export class CrearParticipanteHojaRutaDto {
  tipoParticipante: ParamTipoParticipanteHR
  idTipoParticipante: string
  participanteInterino?: boolean | null
  estaConmigo: boolean
  bandeja: ParamBandeja
  idHojaRuta: string
  idUsuario: string | null

  tareasHR: TareasHojaRutaType | null
  participeEnHojaRuta: boolean

  derivadoA?: ParticipanteDerivacionJSON
  derivadoPor?: ParticipanteDerivacionJSON
  documentosEnLosQueParticipe: string[]

  derivacionAutomaticaConfigurada: boolean
}
