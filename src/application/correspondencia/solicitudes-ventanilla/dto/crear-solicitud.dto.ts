import { ApiProperty } from '@nestjs/swagger'
import {
  CorreoLista,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from '../../../../common/validation'
import { ParamSolicitante } from '../../../../common/constants/parametro.enum'

export enum TipoPersonaEnum {
  PERSONA_JURIDICA = 'PERSONA_JURIDICA',
  PERSONA_NATURAL = 'PERSONA_NATURAL',
}

export enum TipoInstitucionEnum {
  PUBLICA = 'PUBLICA',
  PRIVADA = 'PRIVADA',
}

export class CrearSolicitudDto {
  @ApiProperty({
    example: ParamSolicitante.ENTIDAD_PUBLICA,
  })
  @IsString()
  @IsNotEmpty()
  tipoPersona: ParamSolicitante

  @ApiProperty({
    example: TipoInstitucionEnum.PRIVADA,
  })
  tipoInstitucion?: TipoInstitucionEnum

  @ApiProperty({ example: 'Tigo' })
  nombreInstitucion?: string

  @ApiProperty({
    example: 'ROGER MARQUEZ LIMA',
    description: 'Persona que ingresa la solicitud a la entidad.',
  })
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(100)
  remitente: string

  @ApiProperty({
    example: 'Director General Ejecutivo',
    description: 'Cargo de la persona que ingresa la solicitud a la entidad.',
  })
  cargo?: string

  @ApiProperty({
    example: 'DOC/00001',
    description: 'Cite referencial del documento que ingresa a la entidad.',
  })
  citeReferencial?: string

  @ApiProperty({ example: '1', description: 'Id de la entidad gob.bo' })
  idGobBo?: string

  @ApiProperty({ example: 'Solicitud de certificado de trabajo' })
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(100)
  asunto: string

  @ApiProperty({ example: '123456@gmail.com' })
  @IsNotEmpty()
  @IsEmail()
  @CorreoLista()
  @MaxLength(70)
  @MinLength(4)
  correo: string

  @ApiProperty({ example: 'Es de atención urgente' })
  observaciones?: string

  @ApiProperty({
    example: '1',
    description: 'Id de la ventanilla de la que se genera la solicitud',
  })
  @IsNotEmpty()
  @IsString()
  @IsOptional()
  idVentanilla?: string

  @ApiProperty({
    example: [
      {
        uuid: '123',
        nombre: 'archivo.pdf',
      },
    ],
    description: 'Archivos adjuntos a la solicitud',
  })
  @IsOptional()
  archivos?: Array<{
    uuid: string
    nombre: string
  }>

  @ApiProperty({
    example: 'fotodeperfildeusuario.png',
    description: 'Url de la foto de perfil del usuario si corresponde',
  })
  fotoPerfil?: string | null

  @ApiProperty({
    example: 'M o F',
    description: 'Genero del usuario si corresponde',
  })
  genero?: string | null
}
