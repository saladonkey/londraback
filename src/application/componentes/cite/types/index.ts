export type ValorCite = {
  cite?: string
  hojaRuta?: string
  fecha?: string
  codigo?: string
}

export type ConfigComponenteCite = {
  cite: boolean
  hojaRuta: boolean
  fecha: boolean
  codigo: boolean
}

export const VALOR_CITE_DOCUMENTO = '[CITE_DOCUMENTO]'
export const VALOR_ASUNTO_DOCUMENTO = '[ASUNTO_DOCUMENTO]'
export const VALOR_CITE_HOJA_RUTA = '[CITE_HOJA_RUTA]'
export const VALOR_FECHA = '[FECHA]'
export const VALOR_CODIGO = '[CÓDIGO]'
