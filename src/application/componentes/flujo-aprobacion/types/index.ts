import {
  ParamTipoParticipanteHR,
  ParamValidezLegal,
} from '../../../../common/constants/parametro.enum'
import { EstadoFirmaAprobDocumento } from '../../../correspondencia/aprobaciones-firmas/constant'
import { EstadoRevision } from '../../../correspondencia/revisiones-doc/contant'

export type ValorFlujoAprobacion = {
  de?: ParticipanteDocItem[]
  via?: ParticipanteDocItem[]
  para?: ParticipanteDocItem[]
}

export type ConfigFlujoAprobacionType = {
  de: boolean
  via: boolean
  para: boolean
  requerido: {
    de: boolean
    via: boolean
    para: boolean
  }
}

export type ParticipanteDocItem = {
  idTipo?: string
  tipo: ParamTipoParticipanteHR
  titulo?: string
  idUsuario: string
  nombre: string
  cargoInterino: boolean

  // VALORES QUE SOLO SE AGREGAN PARA EL HTML
  aprobacion?: boolean
  esPropietario?: boolean
  tipoFirma?: ParamValidezLegal
  firmado?: boolean
}

export type RevisionParticipanteDocType = {
  id: string
  participanteDoc: {
    idUsuario: string
    idCargo: string | null
  }
  estado: EstadoRevision
  estadoFirma: EstadoFirmaAprobDocumento
}
