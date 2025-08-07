import { ApiProperty } from '@nestjs/swagger'
import { IsNumberString } from '../../../../common/validation'

export class CrearUsuarioComisionDto {
  @IsNumberString()
  idUsuario: string

  @IsNumberString()
  idOrganismo: string

  @ApiProperty({
    description: 'Fecha de inicio del Comision',
    example: '2023-01-30',
  })
  fechaInicio: string

  @ApiProperty({
    description: 'Fecha de finalización del Comision',
    example: '2023-01-30',
  })
  fechaFin: string | null
}

export class EditarUsuarioComisionDto {
  idUsuario: string
  idOrganismo: string

  @ApiProperty({
    description: 'Fecha de inicio de la Comision',
    example: '2023-01-30',
  })
  fechaInicio: string

  @ApiProperty({
    description: 'Fecha de finalización de la Comision',
    example: '2023-01-30',
  })
  fechaFin: string | null
}

export class EliminarUsuarioComisionDto {
  @IsNumberString()
  idUsuario: string

  @IsNumberString()
  idOrganismo: string
}

export class FinalizarUsuarioComisionDto {
  @IsNumberString()
  idUsuario: string

  @IsNumberString()
  idOrganismo: string
}
