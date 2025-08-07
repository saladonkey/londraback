export type RespuestaVerificarCiudadanoType = {
  codigo: number
  mensaje: string
  datos?: RespuestaDatos[]
}

type RespuestaDatos = {
  activo: number
  numeroDocumento: number
  tipoDocumento: number
  complemento: number
}
