import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, MinLength, IsOptional } from 'class-validator'
import { MaxLength } from '../../../../common/validation'
import { ParamTipoDestinatario } from '../../../../common/constants/parametro.enum'

export class CrearActualizarDestinatariosDto {
  @ApiProperty({
    description:
      'Tipo persona: Entidad publica, entidad privada, persona natural',
    example: 'ENTIDAD_PUBLICA',
    minLength: 3,
    maxLength: 150,
  })
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(70)
  tipo: ParamTipoDestinatario

  @ApiProperty({
    description: 'Nombre del Destinatario a crear',
    example: 'Xavier Hernandez',
    minLength: 3,
    maxLength: 150,
  })
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(150)
  nombre: string

  @ApiProperty({
    description: 'Id de la entidad a la que esta relacionada',
    example: '3',
  })
  idEntidadGobBo?: string

  @ApiProperty({
    description: 'Nombre de la entidad a la que esta relacionada',
    example: 'Servicios Eléctricos Tarija',
  })
  @IsOptional()
  @MinLength(3)
  @MaxLength(100)
  nombreEntidad?: string

  @ApiProperty({
    description: 'Cargo que ocupa el destinatario',
    example: 'Funcionario',
    minLength: 3,
    maxLength: 150,
  })
  @IsOptional()
  @MinLength(3)
  @MaxLength(150)
  cargo?: string

  @ApiProperty({
    description: 'Dirección  donde reside el destinatario',
    example: 'La Paz, Zona Munaypata',
    minLength: 3,
    maxLength: 150,
  })
  @IsOptional()
  @MinLength(3)
  @MaxLength(70)
  direccion?: string
}
