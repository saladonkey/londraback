import { PaginacionQueryDto } from '../../../common/dto/paginacion-query.dto'

export class FiltroProveidosDto extends PaginacionQueryDto {
  proveido: string
  estado?: string
}
