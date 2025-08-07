import { TipoParticipanteDto } from '../../bandeja-documentos/dto'
import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, MaxLength, MinLength } from '../../../../common/validation'

export class CerrarSolicitudDto extends TipoParticipanteDto {
  @ApiProperty({
    description: 'Justificación de cierre de la solicitud',
    example: 'Flujo completado',
  })
  @IsNotEmpty()
  @MinLength(10)
  @MaxLength(100)
  justificacion: string
}
