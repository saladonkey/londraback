import { ApiProperty } from '@nestjs/swagger'
import { TipoParticipanteDto } from '../../bandeja-documentos/dto'

export class FiltroListarDestinatariosDto extends TipoParticipanteDto {
  @ApiProperty({
    example: 'filtro',
    description: 'Filtro de búsqueda, por nombre o nombre del cargo',
  })
  filtro?: string
}
