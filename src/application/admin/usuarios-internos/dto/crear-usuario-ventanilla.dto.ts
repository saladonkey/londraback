import { ApiProperty } from '@nestjs/swagger'

export class CrearUsuarioVentanillaDto {
  @ApiProperty({
    example: '1',
    description: 'Id del usuario a asignar el rol de ventanilla',
  })
  idUsuario: string

  @ApiProperty({
    example: '1',
    description: 'Id de la ventanilla a asignar',
  })
  idVentanilla: string
}
