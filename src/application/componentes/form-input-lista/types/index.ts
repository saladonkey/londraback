export type ConfigFormInputLista = {
  label?: string
  requerido: boolean
  tipo: TipoListaEnum
  opciones: string[]
}

export type ValorFormInputLista = {
  opcionSeleccionada: string[]
}

export enum TipoListaEnum {
  SELECCION_SIMPLE = 'SELECCION_SIMPLE',
  SELECCION_MULTIPLE = 'SELECCION_MULTIPLE',
}
