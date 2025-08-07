import { ParamSolicitante } from '../../../../common/constants/parametro.enum'
import { OrigenHojaRuta } from '../constant'
import {
  DatosOrigenHojaRutaJSON,
  DatosSolicitanteJSON,
  ParticipanteHojaRutaJSON,
} from '../types'

export class CrearHojaRutaDto {
  asunto: string

  idDocumento: string | null

  solicitante: ParamSolicitante

  idOrganismo?: string | null

  origenHojaRuta: OrigenHojaRuta
  idHojaRutaPadre: string | null

  estaConParticipante: ParticipanteHojaRutaJSON

  datosSolicitante: DatosSolicitanteJSON

  datosOrigen: DatosOrigenHojaRutaJSON

  idVentanillaOrigen: string | null
}
