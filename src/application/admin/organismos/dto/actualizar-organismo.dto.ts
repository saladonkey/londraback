import { ApiProperty } from '@nestjs/swagger'

export class ActualizarOrganismoDto {
  @ApiProperty({
    description: 'ID de la unidad o area',
    example: '1',
    required: true,
  })
  id: string

  @ApiProperty({
    description: 'Nombre de la unidad o area',
    example: 'Unidad de transparencia',
    required: true,
  })
  nombre: string

  @ApiProperty({
    description: 'Nombre de la unidad o area',
    example: 'Unidad de transparencia',
    required: true,
  })
  sigla: string

  @ApiProperty({
    description: 'ID de la unidad o area de la que depende',
    example: '1',
  })
  idOrganismoPadre: string | null

  idRegional?: string

  estado?: string

  mpath?: string
}
