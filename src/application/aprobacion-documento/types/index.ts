import { TipoArchivo } from '../../correspondencia/documentos/constant'

export type ArchivosPdfParaAprobarType = {
  nombreFisico: string
  tamanioArchivo: number
  tamanioArchivosAdjuntos?: number
  tipo: TipoArchivo
  idFirmaAprobacion: string
}

export type AdjuntoFirmAprob = {
  nombreFisico: string
  tamanioArchivo: number
  idFirmaAprobacion: string
}
