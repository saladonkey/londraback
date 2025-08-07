import {
  CorreoLista,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
} from '../../../../common/validation'
import { ApiProperty } from '@nestjs/swagger'
import { Genero } from '../../../../common/constants'
import { MaxLength, MinLength } from 'class-validator'

export class ActualizarUsuarioInternoDto {
  @ApiProperty({ example: 'M' })
  @IsEnum(Genero)
  @IsOptional()
  genero?: string

  @ApiProperty({ example: '123456@gmail.com' })
  @IsNotEmpty()
  @IsEmail()
  @CorreoLista()
  @IsOptional()
  correoElectronico?: string

  @ApiProperty({ example: '7521589' })
  @IsOptional()
  telefono?: string
}

export class JustificacionModificacionDto {
  @ApiProperty({
    description: 'motivo de baja, inactivacion y activacion',
    example: 'Se encuentra de bacaciones',
    minLength: 15,
    maxLength: 100,
  })
  @IsNotEmpty()
  @MinLength(15)
  @MaxLength(100)
  justificacion: string
}
