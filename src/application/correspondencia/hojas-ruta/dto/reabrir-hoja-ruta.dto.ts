import { TipoParticipanteDto } from '../../bandeja-documentos/dto'
import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, MaxLength, MinLength } from '../../../../common/validation'

export class ReabrirHojaRutaDto extends TipoParticipanteDto {
  @ApiProperty({
    description: 'Justificación de reapertura de la hoja de ruta',
    example: 'Flujo completado',
  })
  @IsNotEmpty()
  @MinLength(10)
  @MaxLength(100)
  justificacion: string
}
