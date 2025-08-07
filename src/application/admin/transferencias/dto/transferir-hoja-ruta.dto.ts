import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, ValidateNested } from '../../../../common/validation'
import { Type } from 'class-transformer'

export class UsuarioTransferenciaDto {
  @ApiProperty({
    description: 'Id del usuario',
    required: true,
    example: '1',
  })
  idUsuario: string

  @ApiProperty({
    description: 'Id del rol',
    required: true,
    example: '1',
  })
  idRol: string
}

export class UsuarioDestinoTransferenciaDto {
  @ApiProperty({
    description: 'Id del usuario',
    required: true,
    example: '1',
  })
  idUsuario: string

  @ApiProperty({
    description: 'Id del rol',
    required: true,
    example: '1',
  })
  idRol: string

  @ApiProperty({
    description: 'Id del cargo al que se esta transfiere la hoja de ruta',
    required: true,
    example: '1',
  })
  idCargo: string
}

export class TransferirHojaRutaDto {
  @ApiProperty({
    description: 'Ids de las hojas de ruta a transferir',
    required: true,
    example: ['1', '2'],
  })
  @IsNotEmpty()
  idsHojasRuta: string[]

  @ApiProperty({
    description: 'Usuario al que se le transferirán las hojas de ruta.',
    type: UsuarioDestinoTransferenciaDto,
  })
  @IsNotEmpty()
  @Type(() => UsuarioDestinoTransferenciaDto)
  @ValidateNested({ each: true })
  usuarioDestino: UsuarioDestinoTransferenciaDto

  @ApiProperty({
    description: 'Usuario propietario de la hoja de ruta',
    required: true,
    example: '1',
  })
  @IsNotEmpty()
  @Type(() => UsuarioTransferenciaDto)
  @ValidateNested({ each: true })
  usuarioPropietario: UsuarioTransferenciaDto
}
