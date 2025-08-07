import { ApiProperty } from '@nestjs/swagger'
import { PersonaDto } from '../../../../core/usuario/dto/persona.dto'
import { IdRolEnum } from '../../../../core/authorization/rol.enum'
import { AsignarRolesDto } from './asignar-roles-usuario-interno.dto'

export class AsignacionDeCargosDto {
  @ApiProperty({
    description: 'Id de la asignación del cargo',
    example: '1',
  })
  id: string

  @ApiProperty({
    description: 'Id del usuario interno',
    example: '1',
  })
  idUsuario: string

  @ApiProperty({
    description: 'Nombre del cargo asignado al usuario',
    example: 'JEFE DE UNIDAD',
  })
  nombreCargo: string

  @ApiProperty({
    description: 'Nombre del organismo al que pertenece el carg',
    example: 'UNIDAD DE CORRESPONDENCIA',
  })
  nombreOrganismo: string

  @ApiProperty({
    description: 'Id del cargo',
    example: '1',
  })
  idCargo: string

  @ApiProperty({
    description: 'Estado de la asignación del cargo',
    example: 'ACTIVO',
  })
  estado: string

  @ApiProperty({
    description: 'Fecha de inicio de la asignación del cargo',
    example: '2021-07-01',
  })
  fechaInicio: string

  @ApiProperty({
    description: 'Fecha fin de la asignación del cargo',
    example: '2021-08-01',
  })
  fechaFin?: string | null

  @ApiProperty({
    description: 'Tipo de asignación { id, codigo, nombre }',
    example: { id: '123', codigo: 'TITULAR', nombre: 'Titular' },
  })
  paramTipoAsignacion: {
    id: string
    codigo: string
    nombre: string
  }
}

export class AsignacionDeComisionesDto {
  @ApiProperty({
    description: 'Id de la asignación de la comisión',
    example: '1',
  })
  id: string

  @ApiProperty({
    description: 'Id del usuario interno',
    example: '1',
  })
  idUsuario: string

  @ApiProperty({
    description: 'Id del organismo',
    example: '1',
  })
  idOrganismo: string

  @ApiProperty({
    description: 'Nombre del organismo al que pertenece el carg',
    example: 'UNIDAD DE CORRESPONDENCIA',
  })
  nombreOrganismo: string

  @ApiProperty({
    description: 'Estado de la asignación del cargo',
    example: 'ACTIVO',
  })
  estado: string

  @ApiProperty({
    description: 'Fecha de inicio de la asignación del cargo',
    example: '2021-07-01',
  })
  fechaInicio: string

  @ApiProperty({
    description: 'Fecha fin de la asignación del cargo',
    example: '2021-08-01',
  })
  fechaFin?: string | null
}

export class UsuarioInternoDto {
  @ApiProperty({
    description: 'Id del usuario interno',
    example: '1',
  })
  id: string

  @ApiProperty({
    description: 'Correo electrónico del usuario interno',
    example: 'juan@gmail.com',
  })
  correoElectronico: string

  @ApiProperty({
    description: 'Nombres del usuario interno',
    example: 'Juan',
  })
  persona: PersonaDto

  @ApiProperty({
    description: 'Roles del usuario interno',
    example: [`${IdRolEnum.ADMINISTRADOR_ENTIDAD}`],
  })
  roles: Array<string>

  @ApiProperty({
    description: 'Estado del usuario interno',
    type: [AsignarRolesDto],
  })
  asignacionesRoles: AsignarRolesDto[]

  @ApiProperty({
    description: 'Lista de cargos asignados al usuario',
    type: [AsignacionDeCargosDto],
  })
  asignacionesCargos: AsignacionDeCargosDto[]

  @ApiProperty({
    description: 'Lista de comisiones asignadas al usuario',
    type: [AsignacionDeComisionesDto],
  })
  asignacionesComisiones: AsignacionDeComisionesDto[]

  @ApiProperty({
    description: 'Indicador para saber el estado del usuario',
    example: 'ACTIVO',
  })
  estado: string
}
