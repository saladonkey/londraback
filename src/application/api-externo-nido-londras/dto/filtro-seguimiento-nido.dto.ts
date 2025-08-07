import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, IsString } from '../../../common/validation'

export class FiltroSeguimientoNidoDto {
  @ApiProperty({
    description: 'Cite de la hoja de ruta asociada al seguimiento',
    example: 'HR/CITE/0001/2025',
  })
  @IsString()
  @IsNotEmpty()
  citeHojaRuta: string
}
