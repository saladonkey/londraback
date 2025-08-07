import { DatoJSON } from '../constant'

export class GenerarPdfPlantillaDto {
  idDocumento: string
}

export class GenerarPdfItem {
  etiqueta: string
  valor: DatoJSON
  posicion: number
  contenidoEJS: string
}
