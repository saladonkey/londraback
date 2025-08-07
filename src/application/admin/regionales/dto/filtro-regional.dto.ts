import { Transform } from 'class-transformer'
import { ApiPropertyOptional } from '@nestjs/swagger'
import { PaginacionQueryDto } from '../../../../common/dto/paginacion-query.dto'

export class FiltrosRegionalDto extends PaginacionQueryDto {
  @Transform(({ value }) => (value ? String(value).split(',') : null))
  @ApiPropertyOptional()
  readonly nombre?: string

  @ApiPropertyOptional()
  readonly sigla?: string

  @ApiPropertyOptional()
  readonly estadoGestor?: string

  @ApiPropertyOptional()
  readonly estado?: string
}

export class FiltrosGestorDto extends PaginacionQueryDto {
  @Transform(({ value }) => (value ? String(value).split(',') : null))
  @ApiPropertyOptional()
  estado?: string

  idRegional?: string

  gestorSalida?: boolean
}
