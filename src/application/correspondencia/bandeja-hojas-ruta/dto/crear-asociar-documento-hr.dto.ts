import { TipoParticipanteDto } from '../../bandeja-documentos/dto'
import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty } from '../../../../common/validation'

export class CrearAsociarDocumentoHrDto extends TipoParticipanteDto {
  @ApiProperty({
    description: 'Id de la hoja de ruta',
    example: '1',
  })
  @IsNotEmpty()
  idHojaRuta: string

  @ApiProperty({
    description: 'Id de la plantilla con la que se creara el documento',
    example: '1',
  })
  @IsNotEmpty()
  idPlantilla: string

  @ApiProperty({
    description: 'Valores de los componentes del documento',
    example: { nombre: 'valor' },
  })
  @IsNotEmpty()
  valores: Record<string, string | number | boolean | object>
}
