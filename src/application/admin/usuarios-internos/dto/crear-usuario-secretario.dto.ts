import { ApiProperty } from '@nestjs/swagger'
import { PermisosUsuarioSecretario } from '../constant'

export class CrearUsuarioSecretarioDto {
  @ApiProperty({
    description: 'Id del usuario que sera secretario',
    example: '1',
  })
  idUsuario: string

  @ApiProperty({
    description: 'Id del cargo que se le asignara al secretario',
    example: '1',
  })
  idCargo: string

  @ApiProperty({
    description: 'Permisos del usuario secretario',
  })
  permisos: PermisosUsuarioSecretario
}
