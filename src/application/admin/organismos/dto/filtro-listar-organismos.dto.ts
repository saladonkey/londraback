import { PaginacionQueryDto } from '../../../../common/dto/paginacion-query.dto'

export class FiltrosListarOrganismosDto extends PaginacionQueryDto {
  estado?: string

  ocultarPadre?: string

  idRegional?: string

  excluirOrganismoYDependencias?: boolean
  idsRegionalLista?: { idRegional: string }[] | undefined

  mostrarOrganismoInicial?: boolean

  idOrganismoSeleccionado?: string
}
