import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, IsString } from 'class-validator'
import { RealizarAccionComo } from '../../hojas-ruta/constant'

export class TransferirAlInterinoHrDto {
  @ApiProperty({
    description: 'Id de la hoja de ruta',
    example: '10',
  })
  @IsNotEmpty()
  @IsString()
  idHojaRuta: string

  @ApiProperty({
    description:
      'Id del cargo del usuario que se va a transferir la hoja de ruta.',
    example: '10',
  })
  @IsNotEmpty()
  @IsString()
  realizarAccionComo: RealizarAccionComo
}
