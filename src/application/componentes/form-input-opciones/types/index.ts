export type ConfigFormInputOpciones = {
  label?: string
  requerido: boolean
  tipo: TipoInputOpciones
  opciones: string[]
  horizontal: boolean
}

export type ValorFormInputOpciones = {
  opcionSeleccionada: string[]
}

export enum TipoInputOpciones {
  // Cambiar tipos en el archivo form-input-opciones.ejs
  SELECCION_UNICA = 'SELECCION_UNICA',
  SELECCION_MULTIPLE = 'SELECCION_MULTIPLE',
}
