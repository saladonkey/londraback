import { ApiProperty } from '@nestjs/swagger'
import {
  ParamModalidadCargo,
  ParamTipoCargo,
} from '../../../../common/constants/parametro.enum'
import { IsEnum, MaxLength, MinLength } from '../../../../common/validation'

export class CrearCargoDto {
  @ApiProperty({
    description: 'Nombre del cargo',
    example: 'Director General',
    minLength: 3,
    maxLength: 70,
  })
  @MinLength(3)
  @MaxLength(70)
  nombre: string

  @ApiProperty({
    description: 'Numero de asignación',
    example: '57',
    minLength: 1,
    maxLength: 20,
  })
  @MinLength(1)
  @MaxLength(20)
  numeroAsignacion: string

  @ApiProperty({
    description: 'Tipo de cargo',
    example: ParamTipoCargo.MAE,
  })
  @IsEnum(ParamTipoCargo)
  tipo: ParamTipoCargo

  @ApiProperty({
    description: 'Modalidad de cargo',
    example: ParamModalidadCargo.A_PLAZO_FIJO,
  })
  @IsEnum(ParamModalidadCargo)
  modalidad: ParamModalidadCargo

  @ApiProperty({
    description: 'Clave foranea que referencia la tabla de organismos',
    example: '1',
  })
  idOrganismo: string
}
