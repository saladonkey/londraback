import { ApiProperty } from '@nestjs/swagger'
import { GestorCorrespondenciaEstado } from '../../gestores-correspondencia/constant'
import {
  IsHexColor,
  IsNotEmpty,
  MaxLength,
  MinLength,
} from '../../../../common/validation'

export class CrearRegionalDto {
  @ApiProperty({
    description: 'Nombre de la Regional a crear',
    example: 'Regional Tarija',
    minLength: 3,
    maxLength: 150,
  })
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(150)
  nombre: string
  @ApiProperty({
    description: 'Sigla de la regional a crear',
    example: 'TJA',
    minLength: 1,
    maxLength: 20,
  })
  @MinLength(1)
  @MaxLength(20)
  @IsNotEmpty()
  sigla: string
  @ApiProperty({
    description: 'Color que distingue a la regional a crear',
    example: '#FF0000',
    maxLength: 7,
  })
  @IsHexColor()
  @MaxLength(7)
  @IsNotEmpty()
  color: string

  estadoGestor: GestorCorrespondenciaEstado
  estado?: string
}

export class ActualizarRegionalDto {
  @ApiProperty({
    description: 'Nombre de la regional',
    example: 'Regional Tarija',
    required: true,
  })
  @IsNotEmpty()
  nombre: string
  @ApiProperty({
    description: 'Sigla de la regional a crear',
    example: 'TJA',
    required: true,
  })
  @IsNotEmpty()
  sigla: string
  @ApiProperty({
    description: 'Color que distingue a la regional a crear',
    example: '#FF0000',
    required: true,
  })
  @IsHexColor()
  @IsNotEmpty()
  @MaxLength(7)
  color: string
  estadoGestor: GestorCorrespondenciaEstado
}
