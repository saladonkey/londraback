import { ApiProperty } from '@nestjs/swagger'
import { TipoVentanilla } from '../constant'
import { IsNotEmpty, MaxLength, MinLength } from 'class-validator'

export class CrearVentanillaDto {
  @ApiProperty({
    description:
      'Id del organismo o unidad organizacional a la que pertenece la ventanilla',
    example: '1',
  })
  @IsNotEmpty({
    message: 'Debe seleccionar un organismo',
  })
  idOrganismo: string

  @ApiProperty({
    description: 'Id de la regional a la que pertenece el organismo',
    example: '1',
  })
  idRegional?: string

  @ApiProperty({
    description: 'Nombre de la Ventanilla a crear',
    example: 'Zona sur - San Miguel 1',
    minLength: 3,
    maxLength: 50,
  })
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(50)
  nombre: string

  @ApiProperty({
    description: 'Direccion de la ventanilla a crear',
    example: 'Pedro Salazar #631 esquina, La Paz',
    minLength: 3,
    maxLength: 50,
  })
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(50)
  direccion: string

  tipo: TipoVentanilla

  estado?: string
}
