import { Injectable } from '@nestjs/common'
import * as qrcode from 'qrcode'
import { PUBLIC_PATH } from '../constants'
import path from 'path'
import { FileService } from './file.service'
@Injectable()
export class QrService {
  /**
   * Método que retorna un código QR en base64 a partir de una url
   * @param tieneCite Indica si el documento tiene cite
   * @param urlRedirect string url
   * @returns Promise
   */
  static async generateQrCode(tieneCite: boolean, urlRedirect: string) {
    if (!tieneCite) {
      const qrExample = path.resolve(PUBLIC_PATH, 'qr-example/qr-example.png')
      return await FileService.readFile(qrExample, 'base64')
    }
    return await qrcode.toBuffer(urlRedirect, { width: 300, margin: 2 })
  }
}
