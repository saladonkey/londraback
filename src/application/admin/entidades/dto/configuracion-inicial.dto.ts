import { ApiProperty } from '@nestjs/swagger'
import { CrearEntidadConfigDto } from './crear-entidad-config.dto'
import { CrearUsuarioAdminEntidadDto } from './crear-usuario-admin-entidad.dto'
import { TipoInstancia } from '../constant'
import { IsNumber, IsString, ValidateNested } from 'class-validator'
import { Type } from 'class-transformer'

export class ConfiguracionInicialDto {
  @ApiProperty({
    type: () => CrearEntidadConfigDto,
  })
  entidad: CrearEntidadConfigDto

  @ApiProperty({
    type: () => CrearUsuarioAdminEntidadDto,
  })
  @Type(() => CrearUsuarioAdminEntidadDto)
  @ApiProperty({ type: () => CrearUsuarioAdminEntidadDto })
  administrador: CrearUsuarioAdminEntidadDto
}
export class EditarEntidadDto {
  @ApiProperty({
    description: 'Tipo de entidad',
    example: TipoInstancia.NACIONAL,
  })
  tipoInstancia: TipoInstancia
  @ApiProperty({
    description: 'Logo de la entidad',
    example: '90b57908-cc0c-4f4b-a68d-cfcf4d831.png',
  })
  logo?: string
}

export class archivoImagenDto {
  @ApiProperty()
  @IsString()
  nombreImagenNuevo: string

  @ApiProperty()
  @IsString()
  tipoImagen: string

  @ApiProperty()
  nombreImagenActual?: string

  @ApiProperty({
    description: 'Color de tema de la entidad',
    example: 'orange',
  })
  colorTema?: string
  @IsNumber()
  tamanioBytes: number
}

export class ActualizarLogoEntidadDto {
  @ValidateNested({ each: true })
  @Type(() => archivoImagenDto)
  archivo: archivoImagenDto

  @ApiProperty()
  nombreImagenActual: string | null
}
