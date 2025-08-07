import { UploadExtension } from '../constant'
import { ApiProperty } from '@nestjs/swagger'

export class RespuestaCrearArchivoDto {
  @ApiProperty({
    example: 'archivo1.pdf',
    description: 'Nombre del archivo',
  })
  nombreOriginal: string

  @ApiProperty({
    example: '3cf8f689-dc6b-46fa-a280-3b11be7c5ef6.pdf',
    description: 'Nombre uuid del archivo',
  })
  uuid: string

  @ApiProperty({
    example: UploadExtension.PDF,
    description: 'Extensión del archivo',
  })
  tipo: UploadExtension

  @ApiProperty({
    example: '8400',
    description: 'Tamaño del archivo en bytes',
  })
  tamanioBytes: number

  @ApiProperty({
    example: '8.4KB',
    description: 'Tamaño del archivo en texto',
  })
  tamanioTexto: string

  @ApiProperty({
    example: 'http://__URL__/storage/__UUID__.pdf',
    description: 'URL del archivo',
  })
  url: string

  @ApiProperty({
    example: '1a2b3c4d5e6f7g8h9i0j',
    description: 'Transacción de la subida de archivos',
  })
  transactionId: string
}
