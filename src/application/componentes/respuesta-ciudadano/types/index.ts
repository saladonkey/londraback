import { ParamTipoParticipanteHR } from '../../../../common/constants/parametro.enum'
import { EstadoDocumento } from '../../../correspondencia/documentos/constant'

export type ValorRespuestaCiudadanoType = {
  items: ItemRespuestaCiudadanoType[]
  responderCiudadano: boolean
}

export type ConfiguracionRespuestaCiudadanoType = {
  requerido: boolean
}

export const CamposRequeridosRespuestaCiudadano: Array<
  keyof ItemRespuestaCiudadanoType
> = [
  'idUsuario',
  'idTipoParticipante',
  'nombre',
  'tipoParticipante',
  'idSolicitud',
]

export type ItemRespuestaCiudadanoType = {
  idUsuario: string
  idTipoParticipante: string
  nombre: string
  tipoParticipante: ParamTipoParticipanteHR
  titulo: string
  idSolicitud: string
  citeHojaRuta: string
}

export const EstadoDocumentoRespuestaSolicitud = [EstadoDocumento.FIRMADO]

export type RespuestaCiudadanoType = {
  id: string
  nombre: string
  url: string
  tipo: string
  tamanioBytes: number
  fechaRespuesta: string
}
