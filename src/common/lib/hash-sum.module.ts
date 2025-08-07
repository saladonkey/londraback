import * as fs from 'fs'
import { createHash } from 'crypto'
import path from 'path'
import { FileService } from './file.service'
import { PreconditionFailedException } from '@nestjs/common'

export const checksumFile = (hashName: string, path: string) => {
  return new Promise((resolve, reject) => {
    const hash = createHash(hashName)
    const stream = fs.createReadStream(path)
    stream.on('error', (err) => reject(err))
    stream.on('data', (chunk) => hash.update(chunk))
    stream.on('end', () => resolve(hash.digest('hex')))
  })
}

export const checksumBuffer = (hashName: string, fileBuffer: Buffer) => {
  const hashSum = createHash(hashName)
  hashSum.update(fileBuffer)
  return hashSum.digest('hex')
}

export const getFileBase64 = (path: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    const stream = fs.createReadStream(path)
    const data: (string | Buffer)[] = []

    stream.on('error', (err) => reject(err))
    stream.on('data', (chunk) => data.push(chunk))
    stream.on('end', () =>
      resolve(Buffer.concat(data as Uint8Array[]).toString('base64'))
    )
  })
}

export const getHash256 = (item: string | Buffer): string => {
  return createHash('sha256').update(item).digest('hex')
}

export const getHash256FromPathAndNameFile = async (
  storagePath: string,
  fileName: string
): Promise<string> => {
  const rutaCompletaArchivo = path.resolve(String(storagePath), `${fileName}`)

  const existeArchivo = await FileService.existFile(rutaCompletaArchivo)

  if (!existeArchivo) {
    throw new PreconditionFailedException(
      'No existe el archivo en el dispositivo de almacenamiento'
    )
  }

  const documentoBase64 = await getFileBase64(rutaCompletaArchivo)
  return getHash256(documentoBase64)
}
