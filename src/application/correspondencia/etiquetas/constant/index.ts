export enum EstadoEtiquetaParticipanteHR {
  ACTIVO = 'ACTIVO',
  INACTIVO = 'INACTIVO',
}

export enum EstadoEtiqueta {
  ACTIVO = 'ACTIVO',

  /**
   * Este estado no se utiliza, porque las etiquetas se eliminan físicamente para optimizar las consultas
   * @deprecated
   */
  INACTIVO = 'INACTIVO',
}

export enum AccionEtiqueta {
  ADICIONAR = 'ADICIONAR',
  MODIFICAR = 'MODIFICAR',
  ELIMINAR = 'ELIMINAR',
}
