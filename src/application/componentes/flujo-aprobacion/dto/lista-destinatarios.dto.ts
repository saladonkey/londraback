import { TipoParticipanteDto } from '../../../correspondencia/bandeja-documentos/dto'
import { TipoPermisosDerivacionEnum } from '../../../admin/permisos-derivacion/constant'
import { ParamTipoParticipanteHR } from '../../../../common/constants/parametro.enum'

export class FiltroDestinatarioDto extends TipoParticipanteDto {
  filtro: string
}

export class ParticipanteInfoDto {
  idTipo: string
  tipoPermisoDerivacion: TipoPermisosDerivacionEnum
  tipoParticipante: ParamTipoParticipanteHR
  idOrganismo: string | null
  idOrganismoComision?: string
}
