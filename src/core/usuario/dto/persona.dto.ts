import { Transform } from 'class-transformer'
import {
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  NombreApellido,
  NroDocumento,
  ValidateIf,
} from '../../../common/validation'
import { ApiProperty } from '@nestjs/swagger'
import { TipoDocumento } from '../../../common/constants'

export class PersonaDto {
  @ApiProperty({ example: '4192299' })
  @IsNotEmpty()
  @NroDocumento()
  @Transform(({ value }) => value?.trim())
  nroDocumento: string

  @ApiProperty({ example: 'CI' })
  @IsNotEmpty()
  @IsEnum(TipoDocumento)
  tipoDocumento: TipoDocumento

  @ApiProperty({ example: 'MARIELA' })
  @IsNotEmpty()
  @NombreApellido()
  nombres: string

  @ApiProperty({ example: 'ALCAZAR' })
  @IsString()
  @ValidateIf((o) => !o.segundoApellido)
  @NombreApellido()
  primerApellido?: string

  @ApiProperty({ example: 'ALMARAZ' })
  @ValidateIf((o) => !o.primerApellido)
  @NombreApellido()
  segundoApellido?: string

  @ApiProperty({ example: '2002-05-04' })
  @IsDateString()
  fechaNacimiento?: Date | null

  @ApiProperty({
    description: 'Género',
    example: 'M',
  })
  genero?: string

  @ApiProperty({
    description: 'Teléfono del usuario',
    example: '7521589',
  })
  @IsOptional()
  telefono?: string

  @ApiProperty({ example: '32f26897-cd66-4d1e-9feb-b785994f6a86 ' })
  @IsOptional()
  @IsUUID()
  uuidCiudadano?: string | null

  @ApiProperty({
    description: 'Género',
    example: 'M',
  })
  fotoPerfil?: string
}
