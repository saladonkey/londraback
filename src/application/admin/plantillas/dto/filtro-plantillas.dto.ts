import { PaginacionQueryDto } from '../../../../common/dto/paginacion-query.dto'
import { ParamTipoPlantilla } from '../../../../common/constants/parametro.enum'

export class FiltroPlantillasDto extends PaginacionQueryDto {
  estado?: string

  tiposPlantillas?: ParamTipoPlantilla[]

  excluirIdPlantillas?: string[]

  idsPlantillas?: string[]

  nombre?: string

  sigla?: string

  validez?: string

  multiple?: string

  busquedaExacta?: string // 'true' | 'false'
}
