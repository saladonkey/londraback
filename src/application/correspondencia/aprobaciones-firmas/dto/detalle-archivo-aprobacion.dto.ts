import { EstadoFirmaAprobDocumento } from '../constant'

export class ArchivoGeneradoAdjuntosAprobacionInfo {
  generado: ArchivoAprobacionInfo
  adjuntos: ArchivoAprobacionInfo[]
}

export class ArchivoAprobacionInfo {
  id: string
  nombre: string
  url: string
  tamanioBytes: number | string
  estadoAprobacion: EstadoFirmaAprobDocumento
  adjuntosFirmados?: boolean
}
