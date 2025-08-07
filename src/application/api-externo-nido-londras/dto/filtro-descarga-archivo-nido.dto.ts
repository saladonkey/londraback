import { ApiProperty } from '@nestjs/swagger'
import {
  IsEnum,
  IsHash,
  IsNotEmpty,
  IsString,
  IsUUID,
  MaxLength,
} from '../../../common/validation'

export enum ParamTipoArchivo {
  ArchivoPrincipal = '1',
  ArchivoAdjunto = '2',
}

export const TIPO_ARCHIVO_DESCRIPCIONES = {
  [ParamTipoArchivo.ArchivoPrincipal]: 'Documento principal',
  [ParamTipoArchivo.ArchivoAdjunto]: 'Archivo adjunto',
}

const descripcionTipoArchivo = `<ul>${Object.entries(TIPO_ARCHIVO_DESCRIPCIONES)
  .map(([clave, valor]) => `<li><p><code>${clave} = ${valor}</code></p></li>`)
  .join('')}</ul>`

export class FiltroDescargarArchivoNidoDto {
  @ApiProperty({
    description: 'Id de la transacción',
    example: 'd4b0d1e5-4c1c-4c0f-8b5d-7e6b0a6b8f5f',
  })
  @IsNotEmpty()
  @MaxLength(36)
  @IsUUID(4, { message: 'Se requiere un valor UUID v4' })
  idTransaccion: string

  @ApiProperty({
    description: 'Hash SHA-256 del archivo',
    example: '6d9bbffb8b4f85a92d74e1a05e16be02a939f79f4d3ad5517744deff1c1f12c4',
  })
  @IsString()
  @IsHash('sha256')
  @IsNotEmpty()
  hash: string

  @ApiProperty({
    description: `<div><p>Tipo de archivo:</p><div>${descripcionTipoArchivo}</div></div>`,
    enum: ParamTipoArchivo,
    example: ParamTipoArchivo.ArchivoPrincipal,
  })
  @IsString()
  @IsNotEmpty()
  @IsEnum(ParamTipoArchivo)
  tipo: ParamTipoArchivo
}
