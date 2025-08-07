import { ApiProperty } from '@nestjs/swagger'
import {
  CorreoLista,
  IsEmail,
  IsNotEmpty,
  IsString,
  IsNumber,
  IsOptional,
  ValidateNested,
} from '../../../common/validation'
import { Type } from 'class-transformer'

export class RecuperarCuentaDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsEmail()
  @CorreoLista()
  @ApiProperty({ example: '123456@gmail.com' })
  correoElectronico: string
}

export class ValidarRecuperarCuentaDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  codigo: string
}

export class ActivarCuentaDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  codigo: string
}

export class NuevaContrasenaDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  codigo: string
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  contrasenaNueva: string
}

export class archivoImagenDto {
  @ApiProperty()
  @IsString()
  nombreImagenNuevo: string

  @ApiProperty()
  @IsString()
  tipoImagen: string

  @ApiProperty()
  @IsNumber()
  tamanioBytes: number
}

export class ActualizarFotoPerfilDto {
  @ValidateNested({ each: true })
  @IsOptional()
  @Type(() => archivoImagenDto)
  archivo?: archivoImagenDto

  @ApiProperty()
  nombreImagenActual: string | null

  @ApiProperty()
  @IsOptional()
  eliminarImagenActual?: boolean
}

export class ActualizarPreferenciaDto {
  @ApiProperty()
  @IsString()
  tipo: string

  @ApiProperty()
  valor: string | boolean
}
