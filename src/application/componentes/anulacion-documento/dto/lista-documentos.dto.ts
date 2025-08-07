import { ApiProperty } from '@nestjs/swagger'

export class ListaDocumentosAnulacionDto {
  @ApiProperty({
    example: '1',
    description: 'Id del documento',
  })
  idDocumento: string

  @ApiProperty({
    example: 'AGETIC-NI-2021-0001',
    description: 'Cite generado para el documento',
  })
  cite: string
}
