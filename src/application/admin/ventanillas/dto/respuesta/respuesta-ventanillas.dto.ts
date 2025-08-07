import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, MaxLength, MinLength } from 'class-validator'

export class RegionalRespuestaDto {
  @ApiProperty({ example: '2' })
  id: string

  @ApiProperty({ example: 'La Paz' })
  nombre: string
}
export class OrganismoRespuestaDto {
  @ApiProperty({ example: '1' })
  id: string

  @ApiProperty({ example: 'Agencia de gobierno electrónico' })
  nombre: string
}

export class ListaVentanillasRespuestaDto {
  @ApiProperty({ example: 'ACTIVO' })
  estado: string

  @ApiProperty({ example: '1' })
  id: string

  @ApiProperty({
    description: 'Nombre de la ventanilla',
    example: 'VENTANILLA A',
    minLength: 3,
    maxLength: 50,
  })
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(50)
  nombre: string

  @ApiProperty({
    description: 'Direccion de la ventanilla',
    example: 'Calle Pedro Salazar',
    minLength: 1,
    maxLength: 50,
  })
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(50)
  direccion: string

  @ApiProperty({ example: '1' })
  idOrganismo: string

  @ApiProperty({ example: '2' })
  idRegional: string
  @ApiProperty({ type: RegionalRespuestaDto })
  regional: RegionalRespuestaDto

  @ApiProperty({ type: OrganismoRespuestaDto })
  organismo: OrganismoRespuestaDto
}
export class CrearVentanillaRespuestaDto {
  @ApiProperty({
    example: '1',
  })
  id: string
}
