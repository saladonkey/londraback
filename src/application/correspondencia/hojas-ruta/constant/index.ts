export enum EstadoReferenciaHojaRuta {
  ACTIVO = 'ACTIVO',
  INACTIVO = 'INACTIVO',
}

export enum EstadoAgrupacionHojaRuta {
  ACTIVO = 'ACTIVO',
  INACTIVO = 'INACTIVO',
}

export enum EstadoHojaRutaDocumento {
  ACTIVO = 'ACTIVO',
  INACTIVO = 'INACTIVO',
  PENDIENTE = 'PENDIENTE',
  RECHAZADO = 'RECHAZADO',
}

export enum EstadoHojaRuta {
  NUEVO = 'NUEVO', // SIN CITE
  CREADO = 'CREADO', // Cuando la hoja de ruta ya TIENE CITE (caso cuando el ciudadano crea la solicitud y lo firma)
  EN_PROCESO = 'EN_PROCESO',
  CERRADO = 'CERRADO', //cuando ya se atendió
  // ARCHIVADO = 'ARCHIVADO',
  ANULADO = 'ANULADO',

  ELIMINADO = 'ELIMINADO',
}

export enum EstadoParticipanteHojaRuta {
  ACTIVO = 'ACTIVO',
  INACTIVO = 'INACTIVO',
}

export const JustificacionCierreHRAgrupacion = 'Agrupación de hoja de ruta.'

export { ParamTipoAsignacionCargo as RealizarAccionComo } from '../../../../common/constants/parametro.enum'

export { OrigenCite as OrigenHojaRuta } from '../../gestor-cites/constant'

export enum EstadoRespuestaSolicitud {
  ACTIVO = 'ACTIVO',
  INACTIVO = 'INACTIVO',
}

export const ESTADOS_HOJAS_RUTA_PENDIENTES = [
  EstadoHojaRuta.CREADO,
  EstadoHojaRuta.EN_PROCESO,
]

export const ESTADOS_HOJAS_RUTA_QUE_NO_SE_PUEDE_REFERENCIAR = [
  EstadoHojaRuta.CERRADO,
  EstadoHojaRuta.ANULADO,
  EstadoHojaRuta.ELIMINADO,
]
