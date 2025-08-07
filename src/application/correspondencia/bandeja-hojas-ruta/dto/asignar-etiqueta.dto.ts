import { ApiProperty } from '@nestjs/swagger'
import { IsEnum, IsOptional } from '../../../../common/validation'
import { RealizarAccionComo } from '../../hojas-ruta/constant'

export class AsignarEtiquetaDto {
  @ApiProperty({
    example: '1',
    description: 'Id de la Hoja de Ruta',
  })
  idHojaRuta: string

  @ApiProperty({
    example: '1',
    description: 'Id de la etiqueta',
  })
  idEtiqueta: string

  @ApiProperty({
    enum: RealizarAccionComo,
    description: 'Indica el cargo con el que se está realizando esta acción',
  })
  @IsEnum(RealizarAccionComo)
  @IsOptional()
  realizarAccionComo?: RealizarAccionComo
}
