import { PaginacionQueryDto } from '../../../../common/dto/paginacion-query.dto'
import { IsNotEmpty, IsString } from '../../../../common/validation'

export class FiltroListarDocumentosPorHojaRutaDto extends PaginacionQueryDto {
  @IsString()
  @IsNotEmpty()
  idHojaRuta: string
}
