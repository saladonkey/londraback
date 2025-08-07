import { UploadExtension } from '../../../storage/constant'

export type ArchivoAdjuntoItem = {
  id: string
  uploaded: boolean
  nombreOriginal: string
  nombreUUID: string
  tamanioBytes: number
  tipo: UploadExtension
}

export type ValorArchivoAdjunto = {
  archivos: ArchivoAdjuntoItem[]
}

export type ConfigArchivoAdjunto = {
  cantidad: number
  tamanioMaximoBytes: number
  tipo: UploadExtension
  requerido: boolean
}
