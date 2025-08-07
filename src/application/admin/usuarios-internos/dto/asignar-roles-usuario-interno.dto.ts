import { ApiProperty } from '@nestjs/swagger'
import { IdRolEnum, RolEnum } from '../../../../core/authorization/rol.enum'

export class AsignarRolesDto {
  @ApiProperty({
    description: 'Identificador de la asignación del rol',
    example: '1',
  })
  id?: string

  @ApiProperty({
    description: 'Nombre de la asignación del rol',
    example: 'Analista de Planificación',
  })
  nombreAsignacion?: string

  @ApiProperty({
    description: 'Identificador del tipo de asignación del rol',
    example: '1',
  })
  idAsignacion: string // Rol  ventanilla, las asignaciones son el id de las ventanillas

  @ApiProperty({
    description: 'Identificador del rol',
    example: IdRolEnum.VENTANILLA,
  })
  idRol: string

  @ApiProperty({
    description: 'Nombre del rol',
    example: RolEnum.VENTANILLA,
  })
  rol: string

  @ApiProperty({
    description: 'Tipo de asignación del rol',
    example: RolEnum.VENTANILLA,
  })
  tipoAsignacion?: string

  @ApiProperty({
    description: 'Estado de la asignación del rol',
    example: 'ACTIVO',
  })
  estado: string
}
