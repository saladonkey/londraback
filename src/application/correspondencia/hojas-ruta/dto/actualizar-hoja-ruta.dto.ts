import { ParamSolicitante } from '../../../../common/constants/parametro.enum'
import { EstadoHojaRuta } from '../constant'

export class ActualizarHojaRutaDto {
  idCite?: string
  fechaSolicitud?: Date
  estado?: EstadoHojaRuta
  fechaCierre?: Date
  fechaAnulacion?: Date
  asunto?: string
  solicitante?: ParamSolicitante

  idUsuarioAnulacion?: string
  idCargoAnulacion?: string

  idUsuarioCierre?: string
  idCargoCierre?: string
  motivoCierre?: string
}
