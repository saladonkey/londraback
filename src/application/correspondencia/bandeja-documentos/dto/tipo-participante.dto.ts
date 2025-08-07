import { ApiProperty } from '@nestjs/swagger'
import { IsEnum, IsOptional } from '../../../../common/validation'
import { RealizarAccionComo } from '../../hojas-ruta/constant'

export class TipoParticipanteDto {
  @ApiProperty({
    enum: RealizarAccionComo,
    description: 'Indica el cargo con el que se está realizando esta acción',
  })
  @IsEnum(RealizarAccionComo)
  @IsOptional()
  realizarAccionComo?: RealizarAccionComo
}
