export enum UsuarioGestorCorrespondenciaEstado {
  ACTIVO = 'ACTIVO',
  INACTIVO = 'INACTIVO',
}

export enum UsuarioVentanillaEstado {
  ACTIVO = 'ACTIVO',
  INACTIVO = 'INACTIVO',
}

export enum UsuarioSecretarioEstado {
  ACTIVO = 'ACTIVO',
  INACTIVO = 'INACTIVO',
}

export enum UsuarioJustificacionEstado {
  ACTIVO = 'ACTIVO',
  INACTIVO = 'INACTIVO',
}

export type PermisosUsuarioSecretario = {
  bandejas: {
    modulo: string
    tab: string | null
    acceso: boolean
  }[]
  hojaRuta: {
    revisar: boolean
    derivar: boolean
    seguimiento: boolean
    cerrar: boolean
    eliminar: boolean
  }
  documento: {
    crear: boolean
    enviar: boolean
    seguimiento: boolean
    ver: boolean
  }
}
