export interface IAprobacionRequest {
  tipoDocumento: 'PDF' | 'JSON'
  documento: string
  hashDocumento: string
  idTramite: string
  descripcion: string
  accessToken: string
}

export interface IAprobacionVerificar {
  archivo: string
}

export interface IAprobacionVerificarTransaccion {
  archivo: string
  codigoOperacion: string
}

export type IRespuestaVerificarRegistros = {
  fechaSolicitud: string
  nombres: string
  primerApellido: string
  segundoApellido: string
  descripcion: string
  timestamp: any
  nroDocumento: string
  clienteId: string
}

export type IRespuestaVerificar = {
  verificacionCorrecta: boolean
  registros: IRespuestaVerificarRegistros[]
}

export type ISolicitudMultiple = {
  idTramite: string
  accessToken: string
  documentos: IDatosDocumento[]
}

export type IDatosDocumento = {
  tipoDocumento: string
  hashDocumento: string
  descripcion: string
  documento: string
  uuidDocumento: string
}
export type RespuestaEstadoServicioType = {
  estado: string
}

export type RespuestaSolicitudAprobacionType = {
  finalizado: boolean
  estadoProceso: string
  link: string
}
