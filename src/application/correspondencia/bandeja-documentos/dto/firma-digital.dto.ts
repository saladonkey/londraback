import { ApiProperty } from '@nestjs/swagger'
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsNotEmpty,
  IsString,
} from '../../../../common/validation'
import { MAX_PDF_SIGNED, TipoArchivo } from '../../documentos/constant'
import { Type } from 'class-transformer'

export class PdfBase64Dto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  name: string // id

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  base64: string
}

export interface IdPdfBase64Dto {
  idDocumento: string
  idArchivo: string
  tipoArchivo: TipoArchivo
}

export class IdDocumentosDto {
  @ApiProperty()
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(MAX_PDF_SIGNED)
  @Type(() => String)
  idDocumentos: string[]
}

export class RegistroFirmaDto {
  @ApiProperty()
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(MAX_PDF_SIGNED)
  @Type(() => PdfBase64Dto)
  files: PdfBase64Dto[]
}

export class RegistroLoteFirmaDto extends RegistroFirmaDto {
  @ApiProperty()
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(MAX_PDF_SIGNED * 2)
  @Type(() => DocumentoArchivoDto)
  idDocumentoName: DocumentoArchivoDto[]
}

interface CertificadoFirma {
  ci: string
  nombreSignatario: string
  emailSignatario: string
  finValidez: string
}

export interface ValidacionFirma {
  noModificado: boolean
  cadenaConfianza: boolean
  firmadoDuranteVigencia: boolean
  firmadoAntesRevocacion: boolean
  fechaFirma: string
  certificado: CertificadoFirma
}

export interface DatosFirma {
  nombreSignatario: string
  emailSignatario: string
  ci: string
  fechaFirma: string
}

export class DocumentoArchivoDto {
  idDocumento: string
  name: string
}
