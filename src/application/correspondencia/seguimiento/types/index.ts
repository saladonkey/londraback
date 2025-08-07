export enum AccionesSeguimientoHojaRuta {
  CREO = 'CREO',
  CERRO = 'CERRO',
  SE_AGRUPO = 'SE_AGRUPO',
  RECEPCIONO = 'RECEPCIONO',
  DERIVO = 'DERIVO',
  DERIVO_CON_COPIAS = 'DERIVO_CON_COPIAS',
  AGRUPO = 'AGRUPO',
}

export enum MensajesAccionesSeguimientoHR {
  DERIVO = 'Derivó a:',
  DERIVO_CON_COPIAS = 'Derivó una copia a:',
  CREO = 'Creó la hoja de ruta',
  SE_AGRUPO = 'Se agrupó a la hoja de ruta',
  AGRUPO = 'Agrupó la hoja de ruta',
  CERRO = 'Cerró la hoja de ruta',
  RECEPCIONO = 'Recepcionó la hoja de ruta',
}

export enum AccionesSeguimientoDocumento {
  CREO = 'Creó',
  ENVIO = 'Envió',
  REVISO = 'Revisó',
  APROBO = 'Aprobó',
  RECIBIO = 'Recibió',
  OBSERVO = 'Observó',
  EDITO = 'Editó',
  ACEPTO_ASOCIACION = 'Aceptó asociación a hoja de ruta',
  ENVIO_A_ENTIDAD = 'Envió a entidad',
  RECEPCION_ENTIDAD = 'Recepcionado por',
  RECHAZO_ENTIDAD = 'Rechazado por',
  PENDIENTE_ENVIO = 'Pendiente de envío a entidad',
}

export enum IconosSeguimientoDocumento {
  CREO = 'home',
  ENVIO = 'send',
  REVISO = 'check',
  APROBO = 'recommend',
  RECIBIO = 'markunread_mailbox',
  OBSERVO = 'visibility',
  EDITO = 'edit',
  ACEPTO_ASOCIACION = 'groups',
  ENVIO_A_ENTIDAD = 'public',
  RECEPCION_ENTIDAD = 'drafts',
  RECHAZO_ENTIDAD = 'cancel',
  PENDIENTE_ENVIO = 'schedule',
}

export enum ColoresSeguimientoDocumento {
  CREO = '',
  ENVIO = '#febc32',
  REVISO = '#80be4b',
  APROBO = '#377800',
  RECIBIO = '#4BBEBE',
  OBSERVO = '#dc5959',
  EDITO = '#BE8F4B',
  ACEPTO_ASOCIACION = '#A64BBE',
}
