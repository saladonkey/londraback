import { PaginacionQueryDto } from '../../../../common/dto/paginacion-query.dto'
import {
  Compartido,
  ParamTipoParticipacionDoc,
  ParamValidezLegal,
} from '../../../../common/constants/parametro.enum'
import { Transform } from 'class-transformer'

export type OpcionesConsultaTablaAprobarFirmarType = {
  idsCargos?: string[]
  esVentanilla: boolean
  validezLegal: ParamValidezLegal
  tipoParticipantesDoc?: ParamTipoParticipacionDoc[]
}

export class FiltroDocumentosPendientesAprobacionDto extends PaginacionQueryDto {
  cite?: string
  asunto?: string
  fechaIni?: string
  fechaFin?: string
  compartido?: Compartido
  @Transform(({ value }) => (value ? String(value).split(',') : null))
  clasificacionLista?: Array<string>
  @Transform(({ value }) => (value ? String(value).split(',') : null))
  tipoDocumentoLista?: Array<string>
  @Transform(({ value }) => (value ? String(value).split(',') : null))
  accionRealizada?: Array<string>
  hojarutaCite?: string
  hojarutaAsunto?: string
  fechaIniHojaRuta?: string
  fechaFinHojaRuta?: string
  idDocumento?: string
}
