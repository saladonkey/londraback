export type RespuestaListaEntidadesType = {
  finalizado: boolean
  mensaje: string
  datos: Array<{
    id_entidad: number
    denominacion: string
    sigla: string
    codigo: number | null
    total: string
  }>
  metadatos: null
  fecha: string
}

export type DatosEntidadType = {
  id_entidad: number
  denominacion: string
  sigla: string
}
