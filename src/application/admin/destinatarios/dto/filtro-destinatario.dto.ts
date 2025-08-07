import { ApiPropertyOptional } from '@nestjs/swagger'
import { PaginacionQueryDto } from '../../../../common/dto/paginacion-query.dto'
import { Transform } from 'class-transformer'

export class FiltrosDestinatarioDto extends PaginacionQueryDto {
  @ApiPropertyOptional()
  nombre: string

  @ApiPropertyOptional()
  idEntidadGobBo: string

  @ApiPropertyOptional()
  nombreEntidad: string

  @ApiPropertyOptional()
  cargo: string

  @ApiPropertyOptional()
  direccion: string

  @ApiPropertyOptional()
  estado?: string

  @Transform(({ value }) => (value ? String(value).split(',') : null))
  idsTipoPersonaLista?: Array<string>

  @Transform(({ value }) => (value ? String(value).split(',') : null))
  idsEntidadLista?: Array<string>
}
