export class InfoDatosPersonales {
  nroDocumento: string
  tipoDocumento: string
  fechaNacimiento: string | null
  nombres: string
  primerApellido: string
  segundoApellido: string
  genero?: string | null
  fotoPerfil?: string | null
}

export class InfoDatosContacto {
  correoElectronico: string
  telefono: string
}

export class InfoDatosUsuario {
  usuario: string
  estado: string
  estadoJustificacion?: string
}

export class InfoCargo {
  rowId: string
  idUsuarioCargo: string
  idRegional: string
  idCargo: string
  regional: string
  colorRegional: string
  cargo: string
  numeroAsignacion?: string
  organismo: string
  fechaInicio: string
  fechaFin: string
  paramTipoAsignacion: string | null // TITULAR | INTERINO
  tipoAsignacion: string
  docInterino?: {
    id: string
    cite: string
    asunto: string
  }
  estado: string
  estadoCargo: string
}

export class InfoComision {
  rowId: string
  idUsuarioComision: string
  idRegional: string
  idOrganismo: string
  regional: string
  organismo: string
  fechaInicio: string
  fechaFin: string
  estado: string
}

export class InfoCiudadanoEntidad {
  nombre: string
  sigla: string
}

export class InfoRol {
  rowId: string
  idUsuarioRol: string
  idRol: string
  rol: string
  idRegional?: string
  regional?: string
  idVentanilla?: string
  ventanilla?: string
  idGestor?: string
  gestor?: string
  idCargo?: string
  cargo?: string
  estado: string
}

export class InfoUsuarioDto {
  id: string
  datosUsuario: InfoDatosUsuario
  datosPersonales: InfoDatosPersonales
  datosContacto: InfoDatosContacto
  cargos: InfoCargo[]
  comisiones: InfoComision[]
  roles: InfoRol[]
  ciudadanoEntidad: InfoCiudadanoEntidad | null
}
