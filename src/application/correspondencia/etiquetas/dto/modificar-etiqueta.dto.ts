import { ApiProperty } from '@nestjs/swagger'
import {
  IsHexColor,
  IsNotEmpty,
  MaxLength,
} from '../../../../common/validation'

export class ModificarEtiquetaDto {
  @ApiProperty({
    description: 'Nombre de la etiqueta',
    example: 'Correspondencia 2025',
  })
  nombre: string

  @ApiProperty({
    description: 'Color de la etiqueta',
    example: '#FF5733',
  })
  @IsHexColor()
  @IsNotEmpty()
  @MaxLength(7)
  color: string

  @ApiProperty({
    description: 'Id de la etiqueta padre a la que pertenece',
    example: '1',
  })
  idEtiquetaPadre?: string | null
}
