import { ApiProperty } from '@nestjs/swagger'
import {
  ParamModalidadCargo,
  ParamTipoCargo,
} from '../../../../common/constants/parametro.enum'
import { IsEnum, MaxLength, MinLength } from '../../../../common/validation'

export class ActualizarCargoDto {
  @ApiProperty({
    description: 'Identificador del cargo',
    example: '1',
  })
  id: string

  @ApiProperty({
    description: 'Nombre del cargo',
    example: 'Director General',
    minLength: 3,
    maxLength: 100,
  })
  @MinLength(3)
  @MaxLength(100)
  nombre: string

  @ApiProperty({
    description: 'Numero de asignación',
    example: '57',
  })
  numeroAsignacion: string

  @ApiProperty({
    description: 'Tipo de cargo',
    example: ParamTipoCargo.MAE,
  })
  @IsEnum(ParamTipoCargo)
  tipo: ParamTipoCargo

  @ApiProperty({
    description: 'Tipo de modalidad de cargo',
    example: ParamModalidadCargo.TIEMPO_INDEFINIDO,
  })
  @IsEnum(ParamModalidadCargo)
  modalidad: ParamModalidadCargo

  @ApiProperty({
    description: 'Clave foranea que referencia la tabla de organismos',
    example: '1',
  })
  idOrganismo: string

  estado?: string
}
