export class CrearUsuarioRolDto {
  idUsuario: string
  idRol: string

  idCargo?: string
  idVentanilla?: string
  idGestor?: string
}

export class EliminarUsuarioRolDto {
  idUsuario: string
  idRol: string
}
