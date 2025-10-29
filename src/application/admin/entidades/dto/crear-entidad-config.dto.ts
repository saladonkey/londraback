import { ApiProperty } from '@nestjs/swagger'
import { TipoInstancia } from '../constant'
import { EntidadContactosDto } from './editar-entidad-contactos.dto'
import { IsEnum } from 'class-validator'

export class CrearEntidadConfigDto {
  @ApiProperty({
    description: 'Identificador de la entidad con GobBo',
    example: '1',
  })
  idEntidad: string

  @ApiProperty({
    description: 'Nombre de la entidad',
    example:
      'Agencia de Gobierno Electrónico y Tecnologías de Información y Comunicación',
  })
  @IsEnum(TipoInstancia, {
    message: `El tipo debe ser alguno de los siguientes valores: ${Object.values(TipoInstancia).join(', ')}`,
  })
  tipo: TipoInstancia

  @ApiProperty({
    description: 'UUUID de la imagen',
    example: '90b57908-cc0c-4f4b-a68d-cfcf4d831.png',
  })
  logo: string

  @ApiProperty({
    description: 'Color de tema de la entidad',
    example: 'orange',
  })
  colorTema: string

  @ApiProperty({
    description: 'Datos de contactos de la entidad inicial',
    example: 'jsonb',
  })
  contactos: EntidadContactosDto | null
}
