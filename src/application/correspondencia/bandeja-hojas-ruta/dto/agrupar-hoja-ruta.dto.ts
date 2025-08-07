import { TipoParticipanteDto } from '../../bandeja-documentos/dto'
import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty } from '../../../../common/validation'

export class AgruparHojaRutaDto extends TipoParticipanteDto {
  @ApiProperty({
    description: 'Id de la hoja de ruta principal',
    example: '1',
  })
  @IsNotEmpty()
  hojaRutaPrincipal: string

  @ApiProperty({
    description: 'Ids de las hojas de ruta a agrupar',
    example: ['2', '3'],
  })
  @IsNotEmpty()
  hojaRutaAgruparList: string[]
}
