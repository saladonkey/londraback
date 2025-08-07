import { ApiProperty } from '@nestjs/swagger'
import { PaginacionQueryDto } from '../../../../common/dto/paginacion-query.dto'
import { EstadoDocumento } from '../../../correspondencia/documentos/constant'
import { Transform } from 'class-transformer'

export class ListaReferenciasDocumentoExternoDto {
  @ApiProperty({
    example: '1',
    description: 'Id del documento externo',
  })
  idDocumento: string

  @ApiProperty({
    example: 'CITE-EXTERNO-NI-2021-0001',
    description: 'Cite del documento externo',
  })
  cite: string

  @ApiProperty({
    example: 'Informe de auditoría',
    description: 'Asunto del documento',
  })
  asunto: string
}

export class FiltroListaReferenciasDocumentoExternoDto extends PaginacionQueryDto {
  @ApiProperty({
    example: '1',
    description:
      'Id del documento que deseamos excluir de la lista de referencias',
  })
  idDocumento?: string

  @Transform(({ value }) => (value ? String(value).split(',') : null))
  cites?: Array<string>

  @ApiProperty({
    description: 'Estado del documento que deseamos obtener',
  })
  estados?: EstadoDocumento[]
}
