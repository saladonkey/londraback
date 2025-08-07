export type QueryParamsBuscarDocumentoType = {
  cite: string
}

export type RespuestaBuscarDocumentoType = {
  finalizado: boolean
  mensaje: string
  datos: {
    id: string
    cite: string
    asunto: string
    fecha: string
  }
}

export type DatosBuscarDocumentoType = {
  id: string
  cite: string
  asunto: string
  fecha: string
  idDocumentoExterno: string // plantillas-1
}

export type QueryParamsObtenerDocumentoType = {
  cite: string
  ci: string
}

export type RespuestaObtenerDocumentoType = {
  finalizado: boolean
  mensaje: string
  datos: DatosObtenerDocumentoType
}

export type DatosObtenerDocumentoType = {
  base64: string
  referencias: Array<{
    id: string
    asunto: string
    cite: string
    fecha: string // '20/12/2024'
    idDocumentoExterno: string // plantillas-1
  }>
  referenciasExternas: Array<{
    id: string // este debería ser un ID de londra
    asunto: string
    cite: string
    fecha: string //'20/12/2023'
  }>
  adjuntos: Array<{
    id: string
    nombreOriginal: string
  }>
  firmasDocumentos: Array<{
    nombrePersona: string // 'ESCOBAR QUISPE RONALD'
    validezLegal: string // 'CIUDADANIA_DIGITAL'
    firmado: boolean
    fechaAprobacionFirma: string | null // null
  }>
}

export type RespuestaObtenerAdjunto = {
  finalizado: boolean
  mensaje: string
  datos: DatosObtenerAdjuntoType
}

export type DatosObtenerAdjuntoType = {
  base64: string
}
