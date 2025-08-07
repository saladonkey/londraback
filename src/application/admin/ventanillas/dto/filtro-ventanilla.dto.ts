import { ApiPropertyOptional } from '@nestjs/swagger'
import { PaginacionQueryDto } from '../../../../common/dto/paginacion-query.dto'

export class FiltrosVentanillaDto extends PaginacionQueryDto {
  @ApiPropertyOptional()
  idOrganismo?: string | null

  @ApiPropertyOptional()
  idsOrganismoLista?: { idOrganismo: string }[] | undefined

  @ApiPropertyOptional()
  idRegional?: string

  @ApiPropertyOptional()
  idsRegionalLista?: { idRegional: string }[] | undefined

  @ApiPropertyOptional()
  idCargoTitular?: string

  @ApiPropertyOptional()
  nombre?: string

  @ApiPropertyOptional()
  direccion?: string

  @ApiPropertyOptional()
  estado?: string

  @ApiPropertyOptional()
  excluirVentanillaDigital?: boolean
}
