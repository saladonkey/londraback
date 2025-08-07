import { PaginacionQueryDto } from '../../../../common/dto/paginacion-query.dto'
import { CargoEstado } from '../constant'

export class FiltrosListarCargosDto extends PaginacionQueryDto {
  idOrganismo?: string
  idRegional?: string
  estado?: string
  filtro?: string
  numeroAsignacion?: number
  modalidad?: string
  nombre?: CargoEstado
  cargosConUsuario?: boolean
  idsRegionalLista?: { idRegional: string }[] | undefined
  idsOrganismoLista?: { idOrganismo: string }[] | undefined
}
