import { ApiProperty } from '@nestjs/swagger'
import { TipoParticipanteDto } from './tipo-participante.dto'

export class ObservacionDocumentoDto extends TipoParticipanteDto {
  @ApiProperty({
    example: '1',
    description: 'Id del documento',
  })
  observacion?: string

  @ApiProperty({
    example: '1',
    description: 'Observaciones por componente del documento',
  })
  observacionesComponentes?: Record<string, string>
}
