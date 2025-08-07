import { TipoInstancia } from '../constant'

export class CrearEntidadDto {
  idEntidad: string
  nombre: string
  sigla: string
  tipoInstancia: TipoInstancia
}
