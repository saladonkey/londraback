import { CodigosRespuestaNidoEnum } from '../../../../common/constants'

export type RespuestaNidoType<T> = {
  codigoRespuesta: CodigosRespuestaNidoEnum
  mensaje: string
  datos?: T
}

export type NidoDatosEntidadType = {
  id: string
  denominacion: string
  sigla: string
}

export type RespuestaNidoListaEntidadesType = RespuestaNidoType<
  Array<NidoDatosEntidadType>
>

export type RespuestaNidoEnviarSolicitudType = RespuestaNidoType<{
  idTransaccion: string
  hojaRuta: string
  fechaRecepcion: string
}>

export enum ValidezLegalEnum {
  CIUDADANIA_DIGITAL = '1',
  FIRMA_DIGITAL = '2',
}

export enum TipoDescargaArchivo {
  ARCHIVO_PRINCIPAL = '1',
  ARCHIVO_ADJUNTO = '2',
}

export class DocumentoPrincipalNidoDto {
  cite: string
  asunto: string
  hash: string
  validezLegal: ValidezLegalEnum
}

export class AdjuntoNidoDto {
  nombreDocumento: string // nombre físico del adjunto UUID
  hash: string
}

export class EnviarSolicitudNidoType {
  idTransaccion: string
  idDestinatario: string // ID entidad gob.bo
  fechaHoraEnvio: string // DD/MM/YYYY HH:mm:ss
  hojaRuta: string // CITE de la hoja de ruta origen
  hojaRutaRespuesta: string | null
  asunto: string
  remitente?: string
  cargo?: string
  documentoPrincipal: DocumentoPrincipalNidoDto
  adjuntos?: Array<AdjuntoNidoDto>
}
