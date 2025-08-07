import { ApiProperty } from '@nestjs/swagger'

export class CrearHistoricoComisionDto {
  @ApiProperty({
    description: 'Id del usuario',
    example: '1',
  })
  idUsuario: string

  @ApiProperty({
    description: 'Id del organismo',
    example: '1',
  })
  idOrganismo: string

  @ApiProperty({
    description: 'Fecha de inicio de la comisión',
    example: '2021-10-01',
  })
  fechaInicio: Date

  @ApiProperty({
    description: 'Fecha de fin de la comisión',
    example: '2021-10-01',
  })
  fechaFin: Date | null

  @ApiProperty({
    description: 'Fecha de asignación de la comisión',
    example: '2021-10-01',
  })
  fechaAsignacion: Date

  @ApiProperty({
    description: 'Estado',
    example: '1',
  })
  estado: string
}
