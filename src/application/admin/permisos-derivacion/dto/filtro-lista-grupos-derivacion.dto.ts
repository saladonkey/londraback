import { PaginacionQueryDto } from '../../../../common/dto/paginacion-query.dto'
import { ApiProperty } from '@nestjs/swagger'
import { TipoPermisosDerivacionEnum } from '../constant'

export class ParamTipoDerivacionDto {
  @ApiProperty({ example: 'UNIDADES', name: 'tipo' })
  tipo: TipoPermisosDerivacionEnum
}

export class FiltroListaGruposDerivacionDto extends PaginacionQueryDto {
  tipo: TipoPermisosDerivacionEnum
  idRegional?: string
  excluirVentanillaDigital?: boolean
}
