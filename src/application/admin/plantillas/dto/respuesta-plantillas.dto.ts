import { ApiProperty } from '@nestjs/swagger'
import { EstadoPlantilla } from '../constant'

export class RespuestaPlantillasDto {
  @ApiProperty({
    example: '1',
    description: 'Clave primaria de la tabla PlantillaDocumento',
  })
  id: string

  @ApiProperty({
    example: 'Documento estándar',
    description: 'Tipo del documento',
  })
  tipo: string

  @ApiProperty({
    example: 'Nota Interna',
    description: 'Nombre del tipo de documento',
  })
  nombre: string

  @ApiProperty({
    example: 'NI',
    description: 'Sigla del tipo de documento',
  })
  sigla: string

  @ApiProperty({
    example: 'Ciudadanía Digital',
    description: 'Validez legal del documento',
  })
  validezLegal: string

  @ApiProperty({
    example: 'CIUDADANIA_DIGITAL',
    description: 'Código de validez legal del documento',
  })
  validezLegalCodigo: string

  @ApiProperty({
    example: true,
    description: 'Indica si el documento permite multiples usuarios para',
  })
  multiplesPara: boolean

  @ApiProperty({
    example: EstadoPlantilla.PUBLICADO,
    description: 'Estado de la plantilla',
  })
  estado: EstadoPlantilla
}
