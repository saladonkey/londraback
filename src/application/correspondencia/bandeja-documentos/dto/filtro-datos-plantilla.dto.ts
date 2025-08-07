import { TipoParticipanteDto } from './tipo-participante.dto'
import { ApiProperty } from '@nestjs/swagger'

export class FiltroDatosPlantillaDto extends TipoParticipanteDto {
  @ApiProperty({
    example: '1',
    description: 'Id de la plantilla de la que queremos obtener sus datos',
  })
  plantilla?: string

  @ApiProperty({
    example: true,
    description:
      'Indica si se deben obtener los valores iniciales de la plantilla',
  })
  valores?: boolean

  @ApiProperty({
    example: '1',
    description: 'Id de la hoja de ruta a la que se va a asociar el documento.',
  })
  idHojaRuta?: string

  @ApiProperty({
    example: '1',
    description: 'Id del documento que se va a duplicar.',
  })
  duplicar?: string

  citeExterno?: string
}
