import { ApiProperty } from '@nestjs/swagger'

export class ListaDestinatariosRespuestaDto {
  @ApiProperty({ example: 'ACTIVO' })
  estado: string

  @ApiProperty({ example: '1' })
  id: string

  @ApiProperty({ example: 'Daniel Carvajal' })
  nombre: string

  @ApiProperty({ example: '3' })
  idEntidadGobBo: string

  @ApiProperty({ example: 'Aduana Nacional' })
  nombreEntidad: string

  @ApiProperty({ example: 'Funcionario' })
  cargo: string

  @ApiProperty({ example: 'Av. Circunvalacion' })
  direccion: string
}

export class CreacionRespuestaDestinatarioDto {
  @ApiProperty({ example: '1' })
  id: string
}
