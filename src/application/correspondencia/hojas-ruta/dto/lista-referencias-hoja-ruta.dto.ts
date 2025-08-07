import { ApiProperty } from '@nestjs/swagger'
import { PaginacionQueryDto } from '../../../../common/dto/paginacion-query.dto'

export class ListaReferenciasHojaRutaDto {
  @ApiProperty({
    example: '1',
    description: 'Id de la hoja de ruta',
  })
  idHojaRuta: string

  @ApiProperty({
    example: 'AGETIC-2021-0001',
    description: 'Cite generado para la hoja de ruta',
  })
  cite: string
}

export class FiltroListaReferenciasHojaRutaDto extends PaginacionQueryDto {
  @ApiProperty({
    example: '1',
    description:
      'Id de la hoja de ruta que deseamos excluir de la lista de referencias',
  })
  idHojaRuta?: string
}
