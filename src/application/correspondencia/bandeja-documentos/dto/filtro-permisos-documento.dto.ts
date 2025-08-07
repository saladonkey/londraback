import { ParamClasificacion } from '../../../../common/constants/parametro.enum'

export class FiltroPermisosDocumentoDto {
  idsOrganismos: string[]

  idOrganismoUsuario: string | null

  clasificacionPermitida: ParamClasificacion[]
}
