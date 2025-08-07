import { ApiProperty } from '@nestjs/swagger'

export class MostrarEntidadRespuestaDto {
  @ApiProperty({ example: '1' })
  id: string

  @ApiProperty({
    example:
      'Agencia de Gobierno Electrónico y Tecnologías de la Información y Comunicación',
  })
  nombre: string

  @ApiProperty({ example: 'AGETIC' })
  sigla: string

  @ApiProperty({ example: 'NACIONAL' })
  tipoInstancia: string
}
