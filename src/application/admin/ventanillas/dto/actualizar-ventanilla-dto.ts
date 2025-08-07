import { IsNotEmpty } from 'class-validator'
import { TipoVentanilla } from '../constant'
import { ApiProperty } from '@nestjs/swagger'

export class ActualizarVentanillaDto {
  @ApiProperty({
    description: 'ID de la unidad o area de la que depende',
    example: '1',
  })
  @IsNotEmpty()
  idOrganismo: string
  @ApiProperty({
    description: 'ID de la regional de la que depende',
    example: '1',
  })
  @IsNotEmpty()
  idRegional: string
  @IsNotEmpty()
  @ApiProperty({
    description: 'Nombre de la ventanilla',
    example: 'Zona sur - San Miguel 2',
    required: true,
  })
  nombre: string
  @IsNotEmpty()
  @ApiProperty({
    description: 'Direccion de la ventanilla',
    example: 'Pedro Salazar #631 esquina, La Paz',
    required: true,
  })
  direccion: string
  tipo: TipoVentanilla
  estado?: string
}
