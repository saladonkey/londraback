import path from 'path'
import fs from 'fs'
import mkdirp from 'mkdirp'
import https from 'https'
import mime from 'mime-types'
import { v4 as uuid } from 'uuid'
import { createHash } from 'crypto'
import { LoggerService } from '../../core/logger'

export class FileService {
  /**
   * Indica si existe un archivo.
   * @param {String} filePath - Ruta del archivo.
   * @return {Boolean}
   */
  static existFile = async (filePath: string): Promise<boolean> => {
    try {
      const stats: fs.Stats = await new Promise((resolve, reject) =>
        fs.stat(filePath, (err, stats) => (err ? reject(err) : resolve(stats)))
      )
      return stats.isFile()
    } catch (e) {
      return false
    }
  }

  /**
   * Indica si existe un archivo y se puede acceder con el tipo de permiso especificado.
   * @param {string} filePath - Ruta del archivo o directorio.
   * @param {number} mode - Permisos a verificar (fs.constants.R_OK, W_OK, etc.).
   * @returns {Promise<boolean>}
   */
  static hasAccess = async (
    filePath: string,
    mode: number = fs.constants.R_OK
  ): Promise<boolean> => {
    try {
      await fs.promises.access(filePath, mode)
      return true
    } catch {
      return false
    }
  }

  /**
   * Indica si existe un directorio.
   * @param {String} dirPath - Ruta del archivo.
   * @return {Boolean}
   */
  static existDirectory = async (dirPath: string): Promise<boolean> => {
    try {
      const stats: fs.Stats = await new Promise((resolve, reject) =>
        fs.stat(dirPath, (err, stats) => (err ? reject(err) : resolve(stats)))
      )
      return stats.isDirectory()
    } catch (e) {
      return false
    }
  }

  /**
   * Devuelve el contenido de un archivo de texto plano.
   * @param {String} filePath - Ruta del archivo.
   * @param encoding
   * @return {String} contenido del archivo.
   */
  static readFile = (
    filePath: string,
    encoding: BufferEncoding = 'utf-8'
  ): Promise<string> => {
    return new Promise((resolve, reject) => {
      fs.readFile(filePath, { encoding }, (err, data) =>
        err ? reject(err) : resolve(data)
      )
    })
  }

  /**
   * Devuelve el contenido de un archivo binario
   * @param {String} filePath - Ruta del archivo.
   * @return {String} contenido del archivo.
   */
  static readBinaryFile = (filePath: string): Promise<Buffer> => {
    return new Promise((resolve, reject) => {
      fs.readFile(filePath, { encoding: 'binary' }, (err, data: Buffer) =>
        err ? reject(err) : resolve(data)
      )
    })
  }

  /**
   * Devuelve el contenido de un archivo binario
   * @param {String} filePath - Ruta del archivo.
   * @return {String} contenido del archivo.
   */
  static readFileWithoutEncoding = (filePath: string): Promise<Buffer> => {
    return new Promise((resolve, reject) => {
      fs.readFile(filePath, (err, data: Buffer) =>
        err ? reject(err) : resolve(data)
      )
    })
  }

  /**
   * Crea un archivo.
   * @param {String} filePath - Ruta del archivo.
   * @param {String} content  - Contenido del archivo.
   */
  static writeFile = async (
    filePath: string,
    content: string | Buffer
  ): Promise<void> => {
    await mkdirp(path.dirname(filePath))
    await new Promise((resolve, reject) =>
      fs.writeFile(filePath, content, (err) => (err ? reject(err) : resolve(1)))
    )
  }

  /**
   * Elimina un archivo.
   * @param {String} filePath - Ruta del archivo.
   */
  static removeFile = async (filePath: string) => {
    if (await FileService.existFile(filePath)) {
      await new Promise((resolve, reject) =>
        fs.unlink(filePath, (err) => (err ? reject(err) : resolve(1)))
      )
    }
  }

  /**
   * Devuelve una lista de archivos dentro de un directorio.
   * @param {String} dirPath - Ruta del directorio.
   */
  static readdir = (dirPath: string): Promise<string[]> => {
    return new Promise((resolve, reject) =>
      fs.readdir(dirPath, (err, files) => (err ? reject(err) : resolve(files)))
    )
  }

  /**
   * Crea un directorio de manera recursiva
   * @param {String} dirPath - Ruta del directorio.
   */
  static createDir = async (dirPath: string) => {
    await mkdirp(dirPath)
  }

  /**
   * Devuelve metadatos del archivo o directorio
   * @param {String} filePath - Ruta del archivo o directorio.
   */
  static stat = async (filePath: string) => {
    const stats: fs.Stats = await new Promise((resolve, reject) =>
      fs.stat(filePath, (err, stats) => (err ? reject(err) : resolve(stats)))
    )
    return stats
  }

  /**
   * Copia archivos
   * @param {String} source Ruta del archivo origen
   * @param {String} target Ruta del archivo destino
   */
  static copyFile(source: string, target: string) {
    return new Promise((resolve, reject) =>
      fs.copyFile(source, target, (err) => (err ? reject(err) : resolve(1)))
    )
  }

  /**
   * Cambia el nombre de un archivo o directorio
   * @param {String} oldPath Ruta del archivo antiguo
   * @param {String} newPath Ruta del archivo nuevo
   */
  static rename = async (oldPath: string, newPath: string) => {
    await mkdirp(path.dirname(oldPath))
    await mkdirp(path.dirname(newPath))
    return new Promise((resolve, reject) =>
      fs.rename(oldPath, newPath, (err) => (err ? reject(err) : resolve(1)))
    )
  }

  /**
   * Obtiene la fecha de creación de un archivo, compatible con todos los sistemas.
   * @param stats Objeto de estadísticas del archivo.
   * @returns Fecha de creación del archivo.
   */
  static getCreationDate(stats: fs.Stats): Date {
    if (stats.birthtime && stats.birthtime.getTime() !== 0) {
      return stats.birthtime
    }
    // Usar ctime como alternativa
    return stats.ctime
  }

  /**
   * Obtiene el tamaño del archivo en bytes y lo formatea a la unidad especificada.
   * @param {string} path - Ruta del archivo
   * @param {('KB' | 'MB' | 'auto')} [unidad] - Unidad en la que se formateará el tamaño del archivo. Si no se especifica
   * @returns {number | string} - Tamaño del archivo en la unidad especificada. El cual puede tener o no un formato dependiendo de unidad
   */
  static tamanioArchivo = (path: string, unidad?: 'KB' | 'MB' | 'auto') => {
    try {
      const stats = fs.statSync(path)
      const tamanioEnBytes = stats.size

      if (!unidad) return tamanioEnBytes

      let tamanioFormateado: string

      switch (unidad) {
        case 'KB': {
          const tamanioEnKilobytes = tamanioEnBytes / 1024
          tamanioFormateado = `${tamanioEnKilobytes.toFixed(2)} KB`
          break
        }
        case 'MB': {
          const tamanioEnMegabytes = tamanioEnBytes / (1024 * 1024)
          tamanioFormateado = `${tamanioEnMegabytes.toFixed(2)} MB`
          break
        }
        case 'auto': {
          if (tamanioEnBytes < 1024 * 1024) {
            const tamanioEnKilobytes = tamanioEnBytes / 1024
            tamanioFormateado = `${tamanioEnKilobytes.toFixed(2)} KB`
          } else {
            const tamanioEnMegabytes = tamanioEnBytes / (1024 * 1024)
            tamanioFormateado = `${tamanioEnMegabytes.toFixed(2)} MB`
          }
          break
        }
        default:
          tamanioFormateado = `${tamanioEnBytes}`
      }
      return tamanioFormateado
    } catch (e) {
      return '0'
    }
  }

  /**
   * Devuelve la ruta completa para acceder al archivo desde el frontend
   * @param nombreFisico nombre fisico dela rchivo en el storage
   * @param tipo Determina la subcarpeta donde se buscara el archivo (archivo | adjunto | temporal)
   * @returns La url de acceso al archivo
   */
  static getUrlCompleta = (nombreFisico: string, tipo: string) => {
    let subpath = ''
    switch (tipo) {
      case 'archivo':
        subpath = 'documentos/archivo/'
        break
      case 'adjunto':
        subpath = 'documentos/adjunto/'
        break
      case 'temporal':
        subpath = 'storage/archivo/'
        break
      case 'imageHTML':
        subpath = 'storage/image-html/'
        break
    }
    return `${process.env.URL_BACKEND}${subpath}${nombreFisico}`
  }

  /**
   * Descarga un archivo desde una URL y lo guarda en una ruta específica.
   * @param {string} url - URL del archivo a descargar.
   * @param {string} pathGuardar - Ruta donde se guardará el archivo descargado.
   * @param {number} timeout - Tiempo máximo de espera para la descarga en milisegundos. Por defecto: 30000 (30s).
   * @param {Object} options - Opciones adicionales para la descarga.
   * @param {boolean} options.overwrite - Si se debe sobrescribir el archivo si ya existe. Por defecto: false(por ejemplo si subo la misma imagen varias veces).
   * @returns {Promise<{ nuevoNombreArchivo: string, rutaFile: string }>} - Objeto con el nombre y la ruta del archivo descargado. (Si falla se retorna los valores vacíos)
   */
  static async downloadFile(
    url: string,
    pathGuardar: string,
    timeout: number = 30000,
    options: { overwrite: boolean } = { overwrite: false }
  ): Promise<{
    nuevoNombreArchivo: string
    rutaFile: string
  }> {
    const logger = LoggerService.getInstance()

    try {
      if (!url || typeof url !== 'string') {
        logger.error(
          '[Download file]:: Error en downloadFile: URL inválida para la descarga'
        )
        return { nuevoNombreArchivo: '', rutaFile: '' }
      }

      return await new Promise((resolve) => {
        let file: fs.WriteStream
        let finalPath = pathGuardar
        let nuevoNombreArchivo = ''
        let fileError = false

        const request = https.get(url, { timeout }, async (response) => {
          if (response.statusCode !== 200) {
            fileError = true
            logger.error(
              `[Download file]:: Error en la descarga. Código de estado: ${response.statusCode}`,
              response
            )
            resolve({ nuevoNombreArchivo: '', rutaFile: '' })
            return
          }

          try {
            // Obtener la extensión del archivo
            const mimeType = response.headers['content-type']?.split(';')[0]
            const mimeExt = mime.extension(mimeType || '')
            const extension = mimeExt ? mimeExt.toString() : undefined

            if (!extension) {
              logger.error(
                '[Download file]:: Error al obtener la extensión del archivo'
              )
              resolve({ nuevoNombreArchivo: '', rutaFile: '' })
              return
            }

            const hash = createHash('sha256').update(uuid()).digest('hex')
            nuevoNombreArchivo = `${hash}.${extension}`

            const baseBath = path.resolve(pathGuardar, extension)
            finalPath = path.resolve(baseBath, nuevoNombreArchivo)

            // Verificar si el archivo ya existe para sobrescribir
            if (!options.overwrite && fs.existsSync(finalPath)) {
              resolve({
                nuevoNombreArchivo: nuevoNombreArchivo,
                rutaFile: finalPath,
              })
              return
            }

            const existDirectory = await FileService.existDirectory(baseBath)

            if (!existDirectory) {
              await FileService.createDir(baseBath).catch((err) => {
                fileError = true
                logger.error(
                  '[Download file]:: Error al crear el directorio:',
                  err.message
                )
                resolve({ nuevoNombreArchivo: '', rutaFile: '' })
              })
            }

            // Crear el stream de escritura
            file = fs.createWriteStream(finalPath)

            file.on('error', (err) => {
              fileError = true
              file.close()
              logger.error(
                '[Download file]:: Error al escribir en el archivo:',
                err.message
              )
              fs.unlink(finalPath, () => {
                resolve({ nuevoNombreArchivo: '', rutaFile: '' })
              })
            })

            response.pipe(file)

            file.on('finish', () => {
              file.close(() => {
                if (!fileError) {
                  resolve({
                    nuevoNombreArchivo: path.basename(finalPath),
                    rutaFile: finalPath,
                  })
                }
              })
            })
          } catch (err) {
            fileError = true
            if (file) file.close()
            logger.error(
              '[Download file]:: Error procesando la respuesta:',
              err.message
            )
            resolve({ nuevoNombreArchivo: '', rutaFile: '' })
          }
        })

        request.on('error', (err) => {
          fileError = true
          if (file) {
            file.close()
            fs.unlink(finalPath, () => {})
          }
          logger.error(
            '[Download file]:: Error en la petición HTTP:',
            err.message
          )
          resolve({ nuevoNombreArchivo: '', rutaFile: '' })
        })

        request.on('timeout', () => {
          fileError = true
          request.destroy()
          if (file) {
            file.close()
            fs.unlink(finalPath, () => {})
          }
          logger.error(
            ' [Download file]::Tiempo de espera agotado para la descarga de:',
            url
          )
          resolve({ nuevoNombreArchivo: '', rutaFile: '' })
        })
      })
    } catch (error) {
      logger.error('[Download file]:: Error en downloadFile:', error.message)
      return { nuevoNombreArchivo: '', rutaFile: '' }
    }
  }
}
