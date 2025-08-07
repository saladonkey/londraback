import { ValorCite } from '../../../componentes/cite/types'
import {
  ParamClasificacion,
  ParamSolicitante,
} from '../../../../common/constants/parametro.enum'
import { DatosDocumentoSalidaDto } from '../../bandeja-documentos/dto/respuesta-documento-salida.dto'
import { CodigosRespuestaNidoEnum } from '../../../../common/constants'
import { TipoDescargaArchivo } from '../../../../core/external-services/nido-londras/types'
import { SolicitudesExternasSalidaEstado } from '../entity/solicitudes-externas-salida.entity'
import { TipoInstitucionEnum } from '../../solicitudes-ventanilla/dto/crear-solicitud.dto'

export enum EstadoArchivoAdjunto {
  ACTIVO = 'ACTIVO',
  INACTIVO = 'INACTIVO',
}

export enum EstadoArchivoGenerado {
  ACTIVO = 'ACTIVO',
  INACTIVO = 'INACTIVO',
}

export enum EstadoDatoDocumento {
  ACTIVO = 'ACTIVO',
  INACTIVO = 'INACTIVO',
}

export enum EstadoDocumento {
  BORRADOR = 'BORRADOR',
  EN_REVISION = 'EN_REVISION',
  OBSERVADO = 'OBSERVADO',
  PENDIENTE_ASOCIACION = 'PENDIENTE_ASOCIACION', // En caso de asociaciones
  ASOCIACION_RECHAZADA = 'ASOCIACION_RECHAZADA', // En caso de asociaciones
  REVISADO = 'REVISADO',

  FIRMADO = 'FIRMADO',
  ANULADO = 'ANULADO',

  ELIMINADO = 'ELIMINADO',
}

export type ResumenJSON = {
  // [key: string]: string | number | boolean | object
  asunto: string
  observaciones?: string
  correo?: string
  solicitante: ParamSolicitante
  clasificacion: ParamClasificacion

  compCite?: ValorCite

  cargo?: string
  remitente?: string
  citeReferencial?: string
  tipoInstitucion?: string
  institucion?: string
  idGobBo?: string // de la entidad

  referencias?: Array<{
    cite: string
    asunto: string
    idDocumento: string
  }>
  referenciasExternas?: Array<{
    cite: string
    asunto: string
    idDocumento: string
  }>
}

export type ConfigDocJSON = {
  permisoParaCompartir?: {
    participanteDe?: boolean
    participanteVia?: boolean
    participantePara?: boolean
  }
}

export enum EstadoParticipanteDoc {
  ACTIVO = 'ACTIVO',
  INACTIVO = 'INACTIVO',
}

export enum EstadoReferenciaDoc {
  ACTIVO = 'ACTIVO',
  INACTIVO = 'INACTIVO',
}

export enum EstadoReferenciaDocExterno {
  ACTIVO = 'ACTIVO',
  INACTIVO = 'INACTIVO',
}

export enum TipoCreacionDocumento {
  ASOCIACION = 'ASOCIACION',
  CREAR = 'CREAR',
}

export enum EstadoPlantillaDocumento {
  ACTIVO = 'ACTIVO',
  INACTIVO = 'INACTIVO',
}

export const MAX_PDF_SIGNED = 50

export enum TipoArchivo {
  GENERADO = 'GENERADO',
  ADJUNTO = 'ADJUNTO',
}

// ESTADO DE LOS DOCUMENTOS PENDIENTES AL MOMENTO DE CAMBIAR TIPO DE ENTIDAD
export const ESTADOS_DOCUMENTOS_PENDIENTES_CAMBIO_ENTIDAD = [
  EstadoDocumento.EN_REVISION,
  EstadoDocumento.PENDIENTE_ASOCIACION,
  EstadoDocumento.REVISADO,
]

export type DatosRecibidosPorApiJSON = {
  cargo: string
  asunto: string
  adjuntos?: Array<{ hash: string; nombreDocumento: string }>
  hojaRuta: string
  remitente: string
  idRemitente: string
  idTransaccion: string
  fechaHoraEnvio: string
  hojaRutaRespuesta?: string | null
  documentoPrincipal: {
    cite: string
    hash: string
    asunto: string
    validezLegal: string
  }
}

export type DatosRecibidosPorVentanillaJSON = {
  tipoPersona: ParamSolicitante
  tipoInstitucion?: TipoInstitucionEnum
  nombreInstitucion?: string
  remitente: string
  cargo?: string
  citeReferencial?: string
  idGobBo?: string
  asunto: string
  correo: string
  observaciones?: string
  idVentanilla?: string
  archivos?: Array<{ uuid: string; nombre: string }>
  fotoPerfil?: string | null
  genero?: string | null
}

export type DatosRecibidosJSON =
  | DatosRecibidosPorApiJSON
  | DatosRecibidosPorVentanillaJSON

export type DatosRespuestaPorApiJSON = {
  fechaCreacion: string
  idTransaccion: string
  hojaRutaDestinatario: string
}

export type DatosRespuestaPorVentanillaJSON = object

export type DatosRespuestaJSON =
  | DatosRespuestaPorApiJSON
  | DatosRespuestaPorVentanillaJSON

export type DatosRespuestaActualizarEstadoTransaccion = {
  codigoRespuesta: CodigosRespuestaNidoEnum
  mensaje: string
  datos?: DatosDocumentoSalidaDto
}

export type DatosRespuestaSolicitudExternaSalidaJSON = {
  respuesta: DatosRespuestaActualizarEstadoTransaccion
  fecha: string
  estado: SolicitudesExternasSalidaEstado
}

export type DescargasPendientesSolicitudExternaEntrada = {
  hash: string
  nombreOriginal: string
  nombreFisico: string
  tipoDescarga: TipoDescargaArchivo
}
