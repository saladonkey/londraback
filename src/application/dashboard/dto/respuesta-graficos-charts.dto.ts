import { ApiProperty } from '@nestjs/swagger'

export class RespuestaGraficosChartsDto {
  @ApiProperty({
    example: 'area',
    description: 'Tipo de grafico a mostrar',
  })
  type: 'area' | 'bar' | 'line' | 'radialBar'

  @ApiProperty({
    example: [
      { name: 'Interno', data: [1, 2, 3] },
      { name: 'Digitales', data: [1, 2, 3] },
    ],
    description: 'Series del grafico',
  })
  graficoSeries: { name: string; data: number[] }[] | string[]

  @ApiProperty({
    example: {
      aling: 'left',
      texto: 'Hojas de ruta por origen',
      textoMinimizado: 'Hojas de ruta',
    },
    description: 'Titulo del grafico',
  })
  titulo: {
    aling: 'left' | 'center' | 'right'
    texto: string
    textoMinimizado: string
  }

  @ApiProperty({
    example: ['ENERO', 'FEBRERO'],
    description: 'Categorías del grafico',
  })
  categorias?: string[]

  labels?: string[]
}
