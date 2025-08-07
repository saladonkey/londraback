import { Compartido } from '../../../../common/constants/parametro.enum'
import { PaginacionQueryDto } from '../../../../common/dto/paginacion-query.dto'
import { Transform } from 'class-transformer'

export class FiltroHojasRutaDto extends PaginacionQueryDto {
  asunto?: string
  hojaRuta?: string
  idHojaRuta?: string

  @Transform(({ value }) => (value ? String(value).split(',') : null))
  estado?: Array<string>

  @Transform(({ value }) => (value ? String(value).split(',') : null))
  accionRealizada?: Array<string>

  //filtro derivado por
  derivadoPor?: string
  proveidoPor?: string
  fechaIniDerivadoPor?: string
  fechaFinDerivadoPor?: string

  //filtro derivado a
  derivadoA?: string
  proveidoA?: string
  fechaIniDerivadoA?: string
  fechaFinDerivadoA?: string

  //filtro cerrado por
  fechaIniCerradoPor?: string
  fechaFinCerradoPor?: string

  //filto ventanilla fisica
  @Transform(({ value }) => (value ? String(value).split(',') : null))
  tipoRemitenteLista?: Array<string>
  @Transform(({ value }) => (value ? String(value).split(',') : null))
  ventanillaLista?: Array<string>
  remitente?: string
  fechaIniRecepcionado?: string
  fechaFinRecepcionado?: string

  //fecha solicitud
  fechaIniSolicitud?: string
  fechaFinSolicitud?: string

  @Transform(({ value }) => (value ? String(value).split(',') : null))
  etiqueta?: string[]

  compartido?: Compartido
}
