import { PaginacionQueryDto } from '../../../../common/dto/paginacion-query.dto'
import { EstadoDocumento } from '../../documentos/constant'

export class FiltroDocumentosHojaRutaDto extends PaginacionQueryDto {
  tieneHojaRuta: boolean
  participaEnHojaRuta: boolean

  hojaRutaEsCopia?: boolean

  idDocumentoPrincipalHR?: string

  cite?: string

  estado?: EstadoDocumento

  asunto?: string
}
