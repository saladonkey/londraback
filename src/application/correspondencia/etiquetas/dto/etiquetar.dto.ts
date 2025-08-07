import { ApiProperty } from '@nestjs/swagger'

export class EtiquetarDto {
  @ApiProperty({
    example: '1',
    description: 'Id de la etiqueta',
  })
  idEtiqueta: string

  @ApiProperty({
    example: '1',
    description: 'Id del participante de la Hoja de Ruta',
  })
  idParticipanteHR: string
}
