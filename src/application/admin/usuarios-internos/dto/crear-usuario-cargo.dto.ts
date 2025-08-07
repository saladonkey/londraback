import { ApiProperty } from '@nestjs/swagger'
import { ParamTipoAsignacionCargo } from '../../../../common/constants/parametro.enum'
import { IsEnum, IsOptional, IsString } from '../../../../common/validation'

export class CrearUsuarioCargoDto {
  @IsString()
  idUsuario: string

  @IsString()
  idCargo: string

  @IsEnum(ParamTipoAsignacionCargo)
  tipoAsignacion: ParamTipoAsignacionCargo

  @IsOptional()
  @IsString()
  idDocInterino?: string | null

  @ApiProperty({
    description: 'Fecha de inicio del cargo',
    example: '2023-01-30',
  })
  @IsString()
  fechaInicio: string

  @ApiProperty({
    description: 'Fecha fin del cargo',
    example: '2023-01-30',
  })
  @IsString()
  @IsOptional()
  fechaFin: string | null
}

export class EditarUsuarioCargoDto {
  @IsString()
  idUsuario: string

  @IsString()
  idCargo: string

  @IsEnum(ParamTipoAsignacionCargo)
  tipoAsignacion: ParamTipoAsignacionCargo

  @IsOptional()
  @IsString()
  idDocInterino?: string | null

  @ApiProperty({
    description: 'Fecha de inicio del cargo',
    example: '2023-01-30',
  })
  @IsString()
  fechaInicio: string

  @ApiProperty({
    description: 'Fecha fin del cargo',
    example: '2023-01-30',
  })
  @IsString()
  @IsOptional()
  fechaFin: string | null
}

export class EliminarUsuarioCargoDto {
  idUsuario: string
  idCargo: string
}

export class FinalizarUsuarioCargoDto {
  idUsuario: string
  idCargo: string
}
