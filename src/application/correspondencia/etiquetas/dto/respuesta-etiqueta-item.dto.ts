import { AccionEtiqueta } from '../constant'

export class RespuestaEtiquetaItemDto {
  id: string
  nombre: string
  color: string
  cantidad: number
  idEtiquetaPadre: string | null
  subetiquetas: RespuestaEtiquetaItemDto[]
  acciones: AccionEtiqueta[]
}
