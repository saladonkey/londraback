import { Transform } from 'class-transformer'
import { PaginacionQueryDto } from '../../../common/dto/paginacion-query.dto'

export class FiltrosUsuarioDto extends PaginacionQueryDto {
  @Transform(({ value }) => (value ? String(value).split(',') : null))
  readonly rol?: Array<string>

  nroDocumento?: string

  idOrganismo?: string

  idCargo?: string

  regional?: string // idRegional

  estado?: string

  usuario?: string

  usuarioFiltro?: string

  //FILTRO CHECKLIST
  @Transform(({ value }) => (value ? String(value).split(',') : null))
  idsRolLista?: Array<string>

  @Transform(({ value }) => (value ? String(value).split(',') : null))
  idsOrganismoLista?: Array<string>

  @Transform(({ value }) => (value ? String(value).split(',') : null))
  idsCargoLista?: Array<string>

  @Transform(({ value }) => (value ? String(value).split(',') : null))
  idsRegionalLista?: Array<string>
}
