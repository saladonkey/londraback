import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty } from '../../../../common/validation'

export class CrearPDFDemo {
  @ApiProperty({
    type: 'string',
    description: 'HTML del documento',
  })
  @IsNotEmpty()
  datos: string // html

  header?: string // html

  footer?: string // html

  margins?: {
    marginLeft: number
    marginRight: number
    marginTop: number
    marginBottom: number
  }

  orientacion?: 'Portrait' | 'Landscape'

  pageSize?: 'A4' | 'A3' | 'A5' | 'Legal' | 'Letter' | 'Tabloid'

  rutaGuardar?: string
}
