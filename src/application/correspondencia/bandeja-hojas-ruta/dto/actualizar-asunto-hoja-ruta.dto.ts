import { TipoParticipanteDto } from '../../bandeja-documentos/dto'
import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, MaxLength, MinLength } from '../../../../common/validation'

export class ActualizarAsuntoHojaRutaDto extends TipoParticipanteDto {
  @ApiProperty({
    example: 'Solicitud de certificado de trabajo gestión 2024',
    description: 'Asunto de la hoja de ruta',
  })
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(100)
  asunto: string
}
