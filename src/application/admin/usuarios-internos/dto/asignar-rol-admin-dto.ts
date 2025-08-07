import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty } from 'class-validator'

export class AsignarRolAdminEntidadDto {
  @IsNotEmpty()
  @ApiProperty({
    description: 'Id del usuario',
    example: '1',
  })
  idUsuario: string

  @IsNotEmpty()
  @ApiProperty({
    description: 'Estado de la asignación del rol Administrador de entidad',
    example: true,
  })
  administradorEntidad: boolean
}
