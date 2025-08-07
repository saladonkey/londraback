import { Transform } from 'class-transformer'
import { PaginacionQueryDto } from '../../../common/dto/paginacion-query.dto'

export class FiltroBandejaCompartidosConmigoDto extends PaginacionQueryDto {
  cite?: string

  asunto?: string

  fechaIni?: string

  fechaFin?: string

  @Transform(({ value }) => (value ? String(value).split(',') : null))
  estadoDocLista?: Array<string>

  @Transform(({ value }) => (value ? String(value).split(',') : null))
  compartidoPorLista?: Array<string>

  @Transform(({ value }) => (value ? String(value).split(',') : null))
  clasificacionLista?: Array<string>

  @Transform(({ value }) => (value ? String(value).split(',') : null))
  tipoDocumentoLista?: Array<string>

  //hojas ruta

  citeHR?: string

  asuntoHR?: string

  @Transform(({ value }) => (value ? String(value).split(',') : null))
  estadoHRLista?: Array<string>
}
