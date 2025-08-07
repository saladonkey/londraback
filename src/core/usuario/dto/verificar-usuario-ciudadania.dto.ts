import { ApiProperty } from '@nestjs/swagger'
import {
  IsDateString,
  IsDefined,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  NroDocumento,
  ValidateIf,
} from '../../../common/validation'
import { NombreApellido } from '../../../common/validation/nombre-apellido.validator'
import { Transform } from 'class-transformer'
import { TipoDocumento } from '../../../common/constants'

export class VerificarIdentidadUsuarioDto {
  @IsNotEmpty()
  @ApiProperty({ name: 'Cédula de identidad', example: '22334455-1I' })
  @NroDocumento(
    {},
    { message: 'Cédula de identidad debe ser un número de documento válido.' }
  )
  @Transform(({ value }) => value?.trim())
  nroDocumento: string

  @ApiProperty({ name: 'Tipo de documento', example: 'CI' })
  @IsEnum(TipoDocumento)
  @IsDefined()
  @IsNotEmpty()
  tipoDocumento: TipoDocumento

  @ApiProperty({ example: '2002-05-04' })
  @IsDateString()
  @IsDefined()
  @IsNotEmpty()
  fechaNacimiento: Date | string

  @ApiProperty({ example: 'REY' })
  @IsNotEmpty()
  @NombreApellido()
  nombres: string

  @ApiProperty({ example: 'LEON' })
  @IsString()
  @IsOptional()
  @ValidateIf((o) => !o.segundoApellido)
  @NombreApellido()
  primerApellido?: string

  @ApiProperty({ example: 'MUFASA' })
  @IsString()
  @IsOptional()
  @ValidateIf((o) => !o.primerApellido)
  @NombreApellido()
  segundoApellido?: string
}
