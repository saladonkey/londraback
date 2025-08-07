import {
  CorreoLista,
  IsDateString,
  IsDefined,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  NroDocumento,
  ValidateIf,
} from '../../../../common/validation'
import { ApiProperty } from '@nestjs/swagger'
import { Genero, TipoDocumento } from '../../../../common/constants'
import { Transform } from 'class-transformer'
import { MinLength } from 'class-validator'

export class CrearUsuarioInternoDto {
  @ApiProperty({ example: '4192299' })
  @IsNotEmpty()
  @NroDocumento()
  @Transform(({ value }) => value?.trim())
  nroDocumento: string

  @ApiProperty({ example: '2002-05-04' })
  @IsDateString()
  fechaNacimiento: string

  @ApiProperty({ example: 'M' })
  @IsEnum(Genero)
  genero: string

  @ApiProperty({ example: '123456@gmail.com' })
  @IsNotEmpty()
  @IsEmail()
  @CorreoLista()
  @IsOptional()
  correoElectronico?: string

  @ApiProperty({ example: '7521589' })
  @IsOptional()
  telefono?: string

  @ApiProperty({ example: 'Eddy' })
  @IsNotEmpty()
  @IsDefined()
  @IsString()
  nombres: string

  @ApiProperty({ example: 'Quispe' })
  @ValidateIf((o) => !o.segundoApellido, {
    message: 'Debe completar los campos de apellido correctamente',
  })
  @IsString()
  @MinLength(2, {
    message: 'Debe completar los campos de apellido correctamente',
  })
  @IsOptional()
  primerApellido?: string

  @ApiProperty({ example: 'Mamani' })
  @ValidateIf((o) => !o.primerApellido, {
    message: 'Debe completar los campos de apellido correctamente',
  })
  @IsString()
  @MinLength(2, {
    message: 'Debe completar los campos de apellido correctamente',
  })
  @IsOptional()
  segundoApellido?: string

  @IsEnum(TipoDocumento)
  @IsNotEmpty()
  @IsDefined()
  @ApiProperty({ example: 'CI' })
  tipoDocumento: TipoDocumento
}
