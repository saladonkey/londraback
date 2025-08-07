import { EstadoDocumento } from '../../../correspondencia/documentos/constant'

export type ValorComponenteAnulacionDocumento = {
  items: ItemComponenteAnulacionDocumento[]
}

export type ItemComponenteAnulacionDocumento = {
  idDocumento: string
  cite: string
  asunto: string
}

export type ConfiguracionComponenteAnulacionDocumento = {
  requerido: boolean
  multiple: boolean
}

export const CamposRequeridosCompAnulacionDoc: Array<
  keyof ItemComponenteAnulacionDocumento
> = ['idDocumento', 'cite']

export const EstadosParaAnularDocumento = [
  EstadoDocumento.REVISADO,
  EstadoDocumento.FIRMADO,
]
