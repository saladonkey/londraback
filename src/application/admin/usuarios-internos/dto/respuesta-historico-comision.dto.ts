import { ApiProperty } from '@nestjs/swagger'

export class RespuestaHistoricoComisionDto {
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
    description: 'Nombre del organismo de la comisión',
    example: 'UNIDAD DE CORRESPONDENCIA',
  })
  nombreOrganismo: string

  @ApiProperty({
    description: 'Estado de la asignación de la comisión',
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
