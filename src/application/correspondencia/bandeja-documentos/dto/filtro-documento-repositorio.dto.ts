import {
  ParamClasificacion,
  ParamTipoParticipacionDoc,
  ParamValidezLegal,
} from '../../../../common/constants/parametro.enum'
import { PaginacionQueryDto } from '../../../../common/dto/paginacion-query.dto'
import { EstadoDocumento } from '../../documentos/constant'
import { Transform } from 'class-transformer'

export class FiltroDocumentoRepositorioDto extends PaginacionQueryDto {
  //documento
  cite?: string
  asunto?: string
  idTipoPlantilla?: string
  tipo?: string
  fechaIni?: string
  fechaFin?: string
  estado?: EstadoDocumento
  regional?: string
  idUsuario?: string
  clasificacion?: ParamClasificacion
  validezLegal?: ParamValidezLegal
  tipoParticipantesDoc?: ParamTipoParticipacionDoc[]
  pendientesDeFirma?: boolean
  esVentanilla?: boolean
  idDocumento?: string

  @Transform(({ value }) => (value ? String(value).split(',') : null))
  tipoDocumentoLista?: Array<string>
  @Transform(({ value }) => (value ? String(value).split(',') : null))
  clasificacionLista?: Array<string>
  @Transform(({ value }) => (value ? String(value).split(',') : null))
  estadoLista?: Array<string>
  @Transform(({ value }) => (value ? String(value).split(',') : null))
  usuarioLista?: Array<string>
  //hoja de ruta
  hojarutaCite?: string
  hojarutaAsunto?: string
  fechaIniHojaRuta?: string
  fechaFinHojaRuta?: string

  ocultarDocumentosEnLosQueParticipe?: boolean

  idOrganismo?: string

  creadoPor: string

  idsCargos?: string[]
}

// Versión final - Documentos -> Repositorio
export class FiltroTablaDocumentosRepositorioDto extends PaginacionQueryDto {
  cite?: string
  asunto?: string
  fechaIni?: string
  fechaFin?: string
  regional?: string
  idUsuario?: string
  estado?: EstadoDocumento
  @Transform(({ value }) => (value ? String(value).split(',') : null))
  clasificacionLista?: Array<string>
  @Transform(({ value }) => (value ? String(value).split(',') : null))
  tipoDocumentoLista?: Array<string>
  hojarutaCite?: string
  hojarutaAsunto?: string
  fechaIniHojaRuta?: string
  fechaFinHojaRuta?: string
}

// Versión final - Documentos -> Autorizados
export class FiltroTablaDocumentosAccesosDto extends PaginacionQueryDto {
  cite?: string
  asunto?: string
  fechaIni?: string
  fechaFin?: string
  creadoPor?: string
  @Transform(({ value }) => (value ? String(value).split(',') : null))
  clasificacionLista?: Array<string>
  @Transform(({ value }) => (value ? String(value).split(',') : null))
  tipoDocumentoLista?: Array<string>
  hojarutaCite?: string
  hojarutaAsunto?: string
  fechaIniHojaRuta?: string
  fechaFinHojaRuta?: string
}
