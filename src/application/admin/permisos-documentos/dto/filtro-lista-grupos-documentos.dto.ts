import { PaginacionQueryDto } from '../../../../common/dto/paginacion-query.dto'
import { ApiProperty } from '@nestjs/swagger'
import { TipoOrigenPermisosDocumentosEnum } from '../constant'

export class ParamTipoDocumentosDto {
  @ApiProperty({ example: 'UNIDADES', name: 'tipo' })
  tipo: TipoOrigenPermisosDocumentosEnum
}

export class FiltroListaGruposDocumentosDto extends PaginacionQueryDto {
  tipo: TipoOrigenPermisosDocumentosEnum
  idRegional?: string
  regional?: string
  usuario?: string
}
