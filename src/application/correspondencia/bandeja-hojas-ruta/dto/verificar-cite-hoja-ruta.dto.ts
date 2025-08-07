import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty } from 'class-validator'
import { IsString, Trim } from '../../../../common/validation'

export class VerificarCiteHojaRutaDto {
  @ApiProperty({
    example: 'CITE-2021-0001',
    description: 'Cite de la hoja de ruta',
  })
  @IsString({
    message: 'Debe ingresar un cite valido.',
  })
  @IsNotEmpty({ message: 'Cite es requerido.' })
  @Trim()
  cite: string
}
