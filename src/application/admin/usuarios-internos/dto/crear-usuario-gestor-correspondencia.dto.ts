import { ApiProperty } from '@nestjs/swagger'

export class CrearUsuarioGestorCorrespondenciaDto {
  @ApiProperty({
    example: '1',
    description: 'Id del usuario a asignar el rol gestor de correspondencia',
  })
  idUsuario: string

  @ApiProperty({
    example: '1',
    description: 'Id del gestor de correspondencia a asignar',
  })
  idGestorCorrespondencia: string
}
