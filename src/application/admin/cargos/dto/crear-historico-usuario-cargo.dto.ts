import { ApiProperty } from '@nestjs/swagger'
import { ParamTipoAsignacionCargo } from '../../../../common/constants/parametro.enum'

export class CrearHistoricoUsuarioCargoDto {
  @ApiProperty({
    description: 'Id del usuario',
    example: '1',
  })
  idUsuario: string

  @ApiProperty({
    description: 'Id del cargo',
    example: '1',
  })
  idCargo: string

  @ApiProperty({
    description: 'Tipo de asignación',
    example: 'TITULAR',
    enum: ParamTipoAsignacionCargo,
  })
  tipoAsignacion: ParamTipoAsignacionCargo

  @ApiProperty({
    description: 'Fecha de inicio de la asignación',
    example: '2021-10-01',
  })
  fechaInicio: Date

  @ApiProperty({
    description: 'Fecha de fin de la asignación',
    example: '2021-10-01',
  })
  fechaFin: Date

  @ApiProperty({
    description: 'Fecha de asignación de la asignación',
    example: '2021-10-01',
  })
  fechaAsignacion: Date

  @ApiProperty({
    description: 'Estado',
    example: '1',
  })
  estado: string
}
