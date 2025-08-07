import { ApiProperty } from '@nestjs/swagger'
import { ValorDerivadoDto } from './detalle-hoja-ruta.dto'

export class DerivacionesUsuarioHojaRutaDto {
  @ApiProperty({
    description: 'Id de la hoja de ruta que se derivo',
    example: '1',
  })
  id: string

  @ApiProperty({
    description: 'Cite de la hoja de ruta que se derivo',
    example: '1',
  })
  cite: string

  @ApiProperty({
    description: 'Valor derivado de la hoja de ruta',
  })
  derivadoA: ValorDerivadoDto
}
