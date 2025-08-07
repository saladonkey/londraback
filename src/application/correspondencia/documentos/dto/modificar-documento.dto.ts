import { ResumenJSON } from '../constant'
import { DatoDto } from './crear-documento.dto'

export class ModificarDocumentoDto {
  idCite?: string
  valores: DatoDto[]
  resumen: ResumenJSON

  estado?: string
}
