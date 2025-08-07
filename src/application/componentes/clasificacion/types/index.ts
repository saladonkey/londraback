import { ParamClasificacion } from '../../../../common/constants/parametro.enum'

export type ClasificacionItem = {
  codigo: ParamClasificacion
  nombre: string
}

export type ClasificacionValorType = {
  item?: ClasificacionItem
}

export type ClasificacionParamsType = {
  opciones: Array<ClasificacionItem>
}

export type ClasificacionConfigType = {
  requerido: boolean
  ocultarEnPdf: boolean
}
