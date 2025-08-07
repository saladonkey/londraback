import { ApiProperty } from '@nestjs/swagger'
import { IsString } from '../../../../common/validation'

export class ReferenciaExternaCreateDto {
  @ApiProperty({
    example: '1',
    description: 'Id de la hoja de ruta',
  })
  @IsString()
  id: string

  @ApiProperty({
    example: 'AGETIC/HR/001/2024',
    description: 'Cite de la hoja de ruta',
  })
  @IsString()
  cite: string
}
