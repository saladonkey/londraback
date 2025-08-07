import { ParamTipoParticipanteHR } from '../../../../common/constants/parametro.enum'

export type ValorDocumentoMasivoType = {
  de?: ParticipanteDocMasivoItem[]
  via?: ParticipanteDocMasivoItem[]
  para: ParticipanteDocMasivoItem[]

  // INDICA SI SE DEBE ENVIAR EL DOCUMENTO MASIVO
  enviarMasivo: boolean
}

export type ParticipanteDocMasivoItem = {
  idTipo: string
  tipo: ParamTipoParticipanteHR
  titulo?: string
  idUsuario: string
  nombre: string
  cargoInterino: boolean
}

export type ConfiguracionDocumentoMasivoType = {
  de: boolean
  via: boolean
  para: boolean
  requerido: {
    de: boolean
    via: boolean
    para: boolean
  }
}

export const CamposRequeridosParticipanteDoc: Array<
  keyof ParticipanteDocMasivoItem
> = ['idTipo', 'tipo', 'idUsuario', 'nombre']
