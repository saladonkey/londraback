import { Transform } from 'class-transformer'
import { PaginacionQueryDto } from '../../../../common/dto/paginacion-query.dto'
import { Compartido } from '../../../../common/constants/parametro.enum'

export class FiltroMisDocumentosDto extends PaginacionQueryDto {
  asunto?: string
  cite?: string
  fechaIni?: string
  fechaFin?: string
  @Transform(({ value }) => (value ? String(value).split(',') : null))
  tipoDocumentoLista?: Array<string>
  @Transform(({ value }) => (value ? String(value).split(',') : null))
  clasificacionLista?: Array<string>
  hojarutaCite?: string
  hojarutaAsunto?: string
  fechaIniHojaRuta?: string
  fechaFinHojaRuta?: string
  compartido?: Compartido

  @Transform(({ value }) => (value ? String(value).split(',') : null))
  accionRealizada?: Array<string>
}
