import { Transform, Type } from 'class-transformer'
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsArray,
  ValidateNested,
  IsEnum,
  MaxLength,
  IsUUID,
} from '../../../common/validation'
import { ApiProperty } from '@nestjs/swagger'

export enum ValidezLegalEnum {
  CIUDADANIA_DIGITAL = '1',
  FIRMA_DIGITAL = '2',
}

export const VALIDEZ_LEGAL_DESCRIPCIONES = {
  [ValidezLegalEnum.CIUDADANIA_DIGITAL]: 'Ciudadanía Digital',
  [ValidezLegalEnum.FIRMA_DIGITAL]: 'Firma Digital',
}

const descripcionValidezLegal = `<ul>${Object.entries(
  VALIDEZ_LEGAL_DESCRIPCIONES
)
  .map(([clave, valor]) => `<li><p><code>${clave} = ${valor}</code></p></li>`)
  .join('')}</ul>`

export class DocumentoPrincipalNidoDto {
  @ApiProperty({
    description: 'Cite del documento principal',
    example: 'DOC-0001-2025',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  cite: string

  @ApiProperty({
    description: 'Asunto del documento principal',
    example: 'Solicitud de información',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  asunto: string

  @ApiProperty({
    description: 'Hash del documento principal',
    example: '123456789',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  hash: string

  @ApiProperty({
    description: `<div><p>Tipo de validez legal:</p><div>${descripcionValidezLegal}</div></div>`,
    example: ValidezLegalEnum.CIUDADANIA_DIGITAL,
    enum: ValidezLegalEnum,
  })
  @IsNotEmpty()
  @IsEnum(ValidezLegalEnum)
  validezLegal: ValidezLegalEnum
}

export class AdjuntoNidoDto {
  @ApiProperty({
    description: 'Nombre del archivo adjunto',
    example: 'adjunto 1.pdf',
  })
  @IsString()
  @MaxLength(255)
  nombreDocumento: string // nombre original

  @ApiProperty({
    description: 'Hash del documento',
    example: '123456789',
  })
  @IsString()
  @MaxLength(255)
  hash: string

  @ApiProperty({
    description: `Tipo de validez legal.\n${descripcionValidezLegal}`,
    example: ValidezLegalEnum.CIUDADANIA_DIGITAL,
    enum: ValidezLegalEnum,
    required: false,
  })
  @IsNotEmpty()
  @IsOptional()
  @IsEnum(ValidezLegalEnum)
  validezLegal?: ValidezLegalEnum
}

export class RecepcionarSolicitudNidoDto {
  @ApiProperty({
    description: 'ID de la transacción',
    example: 'f3157cc5-c5ba-4b24-bf63-c2cc9d46f4d6',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(36)
  @IsUUID(4, { message: 'Se requiere un valor UUID v4' })
  idTransaccion: string

  @ApiProperty({
    description: 'ID del remitente',
    example: '416',
  })
  @IsString()
  @IsNotEmpty()
  idRemitente: string // ID entidad gob.bo

  @ApiProperty({
    description: 'Fecha y hora de envío',
    example: '2025-03-18T20:21:06.322Z',
  })
  @IsString()
  @IsNotEmpty()
  fechaHoraEnvio: string // ISO

  @ApiProperty({
    description: 'CITE de la hoja de ruta origen',
    example: 'CITE-0001-2025',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  hojaRuta: string // CITE de la hoja de ruta origen

  @ApiProperty({
    description: 'CITE de la hoja de ruta a la que se está respondiendo',
    example: 'CITE-RESPUESTA-0001-2025',
    required: false,
  })
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  @MaxLength(255)
  hojaRutaRespuesta?: string | null // CITE de la hoja de ruta a la que se está respondiendo

  @ApiProperty({
    description: 'Asunto del documento',
    example: 'Solicitud de información',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  asunto: string

  @ApiProperty({
    description: 'Remitente del documento',
    example: 'Juan Perez',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  remitente: string

  @ApiProperty({
    description: 'Cargo del remitente',
    example: 'Director',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  cargo: string

  @ApiProperty({
    description: 'Documento principal',
    type: DocumentoPrincipalNidoDto,
  })
  @ValidateNested({
    each: true,
  })
  @Type(() => DocumentoPrincipalNidoDto) // para validar con el dto
  @IsNotEmpty()
  documentoPrincipal: DocumentoPrincipalNidoDto

  @ApiProperty({
    description: 'Lista de documentos adjuntos',
    type: [AdjuntoNidoDto],
    required: false,
  })
  @IsArray()
  @Type(() => AdjuntoNidoDto) // para validar con el dto
  @ValidateNested({ each: true })
  @IsOptional()
  @Transform(({ value }) => value || [])
  adjuntos?: Array<AdjuntoNidoDto>
}
