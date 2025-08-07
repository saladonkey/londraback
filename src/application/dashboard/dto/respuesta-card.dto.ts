import { ApiProperty } from '@nestjs/swagger'

export class RespuestaCardDto {
  @ApiProperty({ example: 'Usuarios activos' })
  titulo: string

  @ApiProperty({ example: 12 })
  contador: number

  @ApiProperty()
  icono: string

  @ApiProperty()
  ruta?: string
}
