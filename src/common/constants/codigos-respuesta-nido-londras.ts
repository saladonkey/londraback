import { Metadata } from '../../core/logger'

/**
 * ESTAS PETICIONES LAS REALIZA EL SISTEMA DE CORRESPONDENCIA (LONDRA)
 * 
 * CODIGOS_RESPUESTA_DEL_NIDO
 * ```
  'N-5002': 'Solicitud enviada con éxito', //              POST /api/enviar (nido responde con codigo 5002)
  'N-5003': 'Solicitud enviada y entregada con éxito', //  POST /api/enviar (nido responde con codigo 5003) responseBody = { cite, fecha }
  'N-4000': 'Archivo no disponible', //                    GET /api/archivo (nido responde con código 4000)

  // Códigos de respuesta genéricos
  'N-2004': 'Error de validación',
  'N-3001': 'Error de token',
  'N-6001': 'Error interno',
  'N-6002': 'Error de timeout',

  'N-0000': 'Tarea completada con éxito', //     GET /api/archivo (nido responde SIN CODIGO - archivo binario)
  'N-5004': 'Tarea completada con éxito', //     GET /api/entidades
  ```
*/
export enum CodigosRespuestaNidoEnum {
  SOLICITUD_ENVIADA = '5002',
  SOLICITUD_ENVIADA_Y_ENTREGADA = '5003',
  ERROR_CORRESPONDENCIA_NO_ENTREGADA = '5005',
  ERROR_ARCHIVO_NO_DISPONIBLE = '4000',
  ERROR_ARCHIVO_INVALIDO = '4002',
  ERROR_ENTIDAD_NO_CONFIGURADA = '6003',
  ERROR_VALIDACION = '2004',
  ERROR_TOKEN_INVALIDO = '3001',
  ERROR_INTERNO = '6001',
  ERROR_TIMEOUT = '6002',
  CONSULTA_EXITOSA = '5004',
}

/**
 * ESTAS PETICIONES LAS REALIZA EL NIDO DE LONDRAS
 * 
 * CODIGOS_RESPUESTA_DE_LONDRA
 * ```
  'L-5001': 'Solicitud recepcionada con éxito', //  POST /api/recepcion (londra responde con codigo 5001) responseBody = { cite, fecha }
  'L-1002': 'Ventanilla no disponible', //          POST /api/recepcion (londra responde con codigo 1002)
  'L-5003': 'Solicitud entregada con éxito', //     POST /api/actualizarEstadoTransaccion (londra responde con codigo 5003)
  'L-4001': 'Hoja de ruta no encontrada', //        GET /api/consulta-hoja-ruta (londra responde con código 4001)
  'L-4000': 'Archivo no disponible', //             GET /api/archivo (londra responde con código 4000)

  // códigos de respuesta genéricos
  'L-2004': 'Error de validación',
  'L-3001': 'Error de token',
  'L-6001': 'Error interno',
  'L-6002': 'Error de timeout',

  'L-0000': 'Tarea completada con éxito', //      GET /api/archivo (londra responde SIN CODIGO - archivo binario)
  'L-5004': 'Tarea completada con éxito', //      GET /api/consulta-hoja-ruta | GET /api/listar-hojas-ruta
  ```
*/
export enum CodigosRespuestaLondraEnum {
  SOLICITUD_RECEPCIONADA = '5001',
  ERROR_VENTANILLA_NO_DISPONIBLE = '1002',
  SOLICITUD_ENTREGADA = '5003',
  ERROR_HOJA_RUTA_NO_DISPONIBLE = '4001',
  ERROR_ARCHIVO_NO_DISPONIBLE = '4000',
  ERROR_ARCHIVO_INVALIDO = '4002',
  ERROR_VALIDACION = '2004',
  ERROR_TOKEN_INVALIDO = '3001',
  ERROR_INTERNO = '6001',
  ERROR_TIMEOUT = '6002',
  CONSULTA_EXITOSA = '5004',
}

export type NidoLondrasExceptionOptions = {
  codigo: CodigosRespuestaLondraEnum
  mensaje?: string
  error?: unknown
  metadata?: Metadata
}

export const InfoCodigosRespuestaNido = {
  [CodigosRespuestaNidoEnum.SOLICITUD_ENVIADA]: `Solicitud enviada con éxito`,
  [CodigosRespuestaNidoEnum.SOLICITUD_ENVIADA_Y_ENTREGADA]: `Solicitud enviada y entregada con éxito`,
  [CodigosRespuestaNidoEnum.ERROR_CORRESPONDENCIA_NO_ENTREGADA]: `La correspondencia no pudo ser entregada`,
  [CodigosRespuestaNidoEnum.ERROR_ARCHIVO_NO_DISPONIBLE]: `El archivo no existe en el sistema`,
  [CodigosRespuestaNidoEnum.ERROR_ARCHIVO_INVALIDO]: `El archivo se encuentra dañado o no es válido`,
  [CodigosRespuestaNidoEnum.ERROR_ENTIDAD_NO_CONFIGURADA]: `La entidad de destino no tiene habilitados los servicios para el envío de correspondencia digital.`,
  [CodigosRespuestaNidoEnum.ERROR_VALIDACION]: `Solicitud inválida. Por favor, contacte al administrador para completar el envío correctamente.`,
  [CodigosRespuestaNidoEnum.ERROR_TOKEN_INVALIDO]: `Los datos de acceso al servicio son inválidos`,
  [CodigosRespuestaNidoEnum.ERROR_INTERNO]: `Ocurrió un error inesperado, intente nuevamente más tarde`,
  [CodigosRespuestaNidoEnum.ERROR_TIMEOUT]: `La solicitud está demorando demasiado tiempo`,
  [CodigosRespuestaNidoEnum.CONSULTA_EXITOSA]: `Operación realizada con éxito`,
}

export const InfoCodigosRespuestaLondra = {
  [CodigosRespuestaLondraEnum.SOLICITUD_RECEPCIONADA]: `Solicitud recepcionada con éxito`,
  [CodigosRespuestaLondraEnum.ERROR_VENTANILLA_NO_DISPONIBLE]: `La entidad no tiene configurado al responsable de recepción`,
  [CodigosRespuestaLondraEnum.SOLICITUD_ENTREGADA]: `Solicitud entregada con éxito`,
  [CodigosRespuestaLondraEnum.ERROR_HOJA_RUTA_NO_DISPONIBLE]: `No se encontró la hoja de ruta solicitada`,
  [CodigosRespuestaLondraEnum.ERROR_ARCHIVO_NO_DISPONIBLE]: `Archivo no disponible`,
  [CodigosRespuestaLondraEnum.ERROR_ARCHIVO_INVALIDO]: `El archivo se encuentra dañado o no es válido`,
  [CodigosRespuestaLondraEnum.ERROR_VALIDACION]: `Solicitud inválida. Por favor, contacte al administrador para completar el envío correctamente.`,
  [CodigosRespuestaLondraEnum.ERROR_TOKEN_INVALIDO]: `Los datos de acceso al servicio son inválidos`,
  [CodigosRespuestaLondraEnum.ERROR_INTERNO]: `Ocurrió un error inesperado, intente nuevamente más tarde`,
  [CodigosRespuestaLondraEnum.ERROR_TIMEOUT]: `La solicitud está demorando demasiado tiempo`,
  [CodigosRespuestaLondraEnum.CONSULTA_EXITOSA]: `Operación realizada con éxito`,
}
