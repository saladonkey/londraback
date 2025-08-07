import { ApiProperty } from '@nestjs/swagger'
import { UsuarioEstado } from '../../../../core/usuario/entity/usuario.entity'
import { ParamTipoAsignacionCargo } from '../../../../common/constants/parametro.enum'

export class AsignacionesRolesDto {
  @ApiProperty({
    description: 'Id de la asignación del rol al usuario',
    example: '1',
  })
  idAsignacion: string

  @ApiProperty({
    description: 'Id del tipo de asignación',
    example: '1',
  })
  idTipoAsignacion: string

  @ApiProperty({
    description: 'Tipo de asignación',
    example: 'VENTANILLA',
  })
  tipoAsignacion: string

  @ApiProperty({
    description: 'Área de Planificación',
    example: '1',
  })
  nombre: string
}

export class RespuestaRolesUsuarioDto {
  @ApiProperty({
    description: 'Id del rol',
    example: '1',
  })
  idRol: string

  @ApiProperty({
    description: 'Id de la asignación del rol al usuario',
    example: 'ADMIN',
  })
  idUsuarioRol: string

  @ApiProperty({
    description: 'Nombre del rol',
    example: 'ADMIN',
  })
  nombre: string

  @ApiProperty({
    description: 'Asiganciones del rol',
    type: [AsignacionesRolesDto],
  })
  asignaciones: AsignacionesRolesDto[]
}

export class RespuestaAsignacionCargos {
  @ApiProperty({
    description: 'Id de la asignación del cargo al usuario',
    example: '1',
  })
  idUsuarioCargo: string

  @ApiProperty({
    description: 'Id del cargo',
    example: '1',
  })
  idCargo: string

  @ApiProperty({
    description: 'Tipo de cargo',
    example: ParamTipoAsignacionCargo.TITULAR,
    enum: ParamTipoAsignacionCargo,
  })
  tipoAsignacion: ParamTipoAsignacionCargo

  @ApiProperty({
    description: 'Nombre del cargo',
    example: 'Director General',
  })
  nombre: string

  @ApiProperty({
    description: 'Organismo del cargo asignado',
  })
  organismo: {
    id: string
    nombre: string
  }
}

export class RespuestaAsignacionComisiones {
  @ApiProperty({
    description: 'Id de la asignación de la comisión al usuario',
    example: '1',
  })
  idUsuarioComision: string

  @ApiProperty({
    description: 'Id del organismo',
    example: '1',
  })
  idOrganismo: string

  @ApiProperty({
    description: 'Nombre del organismo',
    example: 'Dirección General Ejecutiva',
  })
  organismo: string
}

export class RespuestaListaUsuariosInternosDto {
  @ApiProperty({
    description: 'Estado del usuario',
    example: UsuarioEstado.ACTIVE,
  })
  estado: string

  @ApiProperty({
    description:
      'Mensaje que indica la razón por la cual se cambió a esteste estado',
    example: 'Nuevo usuario',
  })
  estadoJustificacion: string

  @ApiProperty({
    description: 'Id del usuario',
    example: '1',
  })
  id: string

  @ApiProperty({
    description: 'Nombre del usuario',
    example: 'Juan Perez',
  })
  nombre: string

  @ApiProperty({
    description: 'Género del usuario',
    example: 'F',
  })
  genero: string

  @ApiProperty({
    description: 'Tipo de documento del usuario',
    example: 'CI',
  })
  tipoDocumento: string

  @ApiProperty({
    description: 'Número de documento del usuario',
    example: '1234567',
  })
  nroDocumento: string

  @ApiProperty({
    description: 'Dirección url de la foto de perfil.',
    example: 'foto-perfil/b7416867-e089-4a83-8da5-159558e96f73.jpeg',
  })
  urlFotoPerfil?: string

  @ApiProperty({
    description:
      'Indicador para saber si cuenta con el rol Administrador de Entidad',
    example: true,
  })
  administradorEntidad: boolean

  @ApiProperty({
    description: 'Fecha de nacimiento del usuario',
    example: '12/12/200',
  })
  fechaNacimiento?: Date | null

  @ApiProperty({
    description: 'Roles asignados al usuario',
    type: [RespuestaRolesUsuarioDto],
  })
  roles: RespuestaRolesUsuarioDto[]

  @ApiProperty({
    description: 'Cargos asignados al usuario',
    type: [RespuestaAsignacionCargos],
  })
  cargos: RespuestaAsignacionCargos[]

  @ApiProperty({
    description: 'Comisiones asignadas al usuario',
    type: [RespuestaAsignacionComisiones],
  })
  comisiones: RespuestaAsignacionComisiones[]
}

export class RespuestaListaUsuariosInternosREgionalDto {
  @ApiProperty({
    description: 'Estado del usuario',
    example: UsuarioEstado.ACTIVE,
  })
  estado: string

  @ApiProperty({
    description: 'Id del usuario',
    example: '1',
  })
  id: string

  @ApiProperty({
    description: 'Nombre del usuario',
    example: 'Juan Perez',
  })
  nombre: string

  @ApiProperty({
    description: 'Tipo de documento del usuario',
    example: 'CI',
  })
  tipoDocumento: string

  @ApiProperty({
    description: 'Número de documento del usuario',
    example: '1234567',
  })
  nroDocumento: string

  @ApiProperty({
    description: 'Fecha de nacimiento del usuario',
    example: '12/12/200',
  })
  fechaNacimiento?: Date | null
}

export class RespuestaListaUsuariosInternosVentanillaDto {
  @ApiProperty({
    description: 'Estado del usuario',
    example: UsuarioEstado.ACTIVE,
  })
  estado: string

  @ApiProperty({
    description: 'Id del usuario',
    example: '1',
  })
  id: string

  @ApiProperty({
    description: 'Id de la ventanilla',
    example: '1',
  })
  idVentanilla: string

  @ApiProperty({
    description: 'Nombre del usuario',
    example: 'Juan Perez',
  })
  nombre: string
}

export class RespuestaListarUsuarioVentanillaDto {
  @ApiProperty({
    description: 'Nombre del usuario ventanilla',
    example: 'Juan Perez',
  })
  filtro: string

  @ApiProperty({
    description: 'Preguntamos si es gestor de correspondencia',
    example: true,
  })
  esGestorCorrespondencia: boolean
}
