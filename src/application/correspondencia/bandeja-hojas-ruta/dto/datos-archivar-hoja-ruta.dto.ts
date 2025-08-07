import { TipoParticipanteDto } from '../../bandeja-documentos/dto'
import { ApiProperty } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { IsNotEmpty } from '../../../../common/validation'

export class DatosArchivarHojaRutaDto extends TipoParticipanteDto {
  @ApiProperty({
    type: [String],
    description: 'Ids de las hojas de ruta a archivar',
    example: ['1', '2'],
  })
  @Type(() => Array<string>)
  @IsNotEmpty({ each: true })
  idsHojaRuta: string[]
}
