import { TipoPermisosDerivacionEnum } from '../constant'
import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty } from 'class-validator'

export class CrearPermisoDerivacionDto {
  @ApiProperty({
    description:
      'Id de la tabla origen (id_organismo | id_cargo | id_ventanilla | id_gestor_correspondencia)',
    example: '1',
  })
  @IsNotEmpty()
  origenId: string

  @ApiProperty({
    description:
      'Tabla origen (organismo | cargo | ventanilla | gestor_correspondencia)',
    example: 'organismo',
  })
  @IsNotEmpty()
  origenTipo: TipoPermisosDerivacionEnum

  @ApiProperty({
    description:
      'Id de la tabla destino (id_organismo | id_cargo | id_ventanilla | id_gestor_correspondencia) con su tipo: idDestino-tipoDestino',
    example: '1-USUARIOS',
  })
  destino: Array<string>
}

export class CrearActualizarPermisoDerivacionDto {
  origenId: string
  origenTipo: TipoPermisosDerivacionEnum
  destinoId: string
  destinoTipo: TipoPermisosDerivacionEnum
}
