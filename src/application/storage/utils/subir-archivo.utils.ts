import path, { extname } from 'path'
import { NotFoundException, PreconditionFailedException } from '@nestjs/common'
import { v4 as uuid } from 'uuid'
import { UtilService } from '../../../common/lib/util.service'
import { FileService } from '../../../common/lib/file.service'
import { cantidadMaximaArchivos, UploadExtension } from '../constant'
import { LoggerService } from '../../../core/logger'
import {
  FILE_TYPE_TYPES,
  STORAGE_NFS_PATH_TEMPORAL,
} from '../../../common/constants'
import { createHash } from 'crypto'
import { OrigenUploadFile } from '../dto/subir-archivos.dto'
import {
  configPorOrigen,
  extensionesFilePermitidaPorOrigen,
} from '../../../common/constants/config-global'

const logger = LoggerService.getInstance()

export const nombreArchivoUID = (_req, file, callback) => {
  const extencionArchivo = extname(file.originalname)?.toLowerCase()

  let nameFile = `${uuid()}${extencionArchivo}`
  if (extencionArchivo.match(/\.(png|jpeg|jpg|gif|svg)$/)) {
    nameFile = `${sha256(nameFile)}${extencionArchivo}`
  }

  file.originalname = UtilService.normalizarNombreArchivo(file.originalname)
  callback(null, `${nameFile}`)
}

export const pngFileFilter = (req, file, callback) => {
  validarCantidadDeArchivos(req.files)
  if (!file.originalname.match(/\.(png|PNG)$/)) {
    req.fileValidationError = 'Solo archivos PNG son permitidos.'
    return callback(null, false)
  }
  callback(null, true)
}

export const jpegFileFilter = (req, file, callback) => {
  validarCantidadDeArchivos(req.files)
  if (!file.originalname.match(/\.(jpeg|JPEG|jpg|JPG)$/)) {
    req.fileValidationError = 'Solo archivos JPEG son permitidos.'
    return callback(null, false)
  }
  callback(null, true)
}

export const csvFileFilter = (req, file, callback) => {
  validarCantidadDeArchivos(req.files)
  if (!file.originalname.match(/\.(csv|CSV|xlsx|XLSX|xls|XLS)$/)) {
    req.fileValidationError = 'Solo archivos CSV , XLSX y ZIP  son permitidos'
    return callback(null, false)
  }
  callback(null, true)
}

export const pdfFilter = (req, file, callback) => {
  validarCantidadDeArchivos(req.files)
  if (!file.originalname.match(/\.(pdf|PDF)$/)) {
    req.fileValidationError = 'Solo archivos PDF son permitidos.'
    return callback(null, false)
  }

  callback(null, true)
}

export const pdfFileFilter = async (file: Express.Multer.File) => {
  const { fileTypeFromFile } = await import('file-type')

  const allowedMimeTypes: string[] = ['pdf']

  const archivoMimeType = await fileTypeFromFile(file?.path)

  if (!archivoMimeType) return false

  if (!allowedMimeTypes.includes(archivoMimeType.ext)) return false

  if (!archivoMimeType.mime) {
    throw new NotFoundException(
      'Ocurrió un error en la verificación del tipo de archivo'
    )
  }
  return (
    archivoMimeType.mime === file.mimetype &&
    archivoMimeType.mime === 'application/pdf'
  )
}

export const rutaStorageArchivo = (_req, file, callback) => {
  const extencionArchivo = extname(file.originalname)?.toLowerCase()

  const dir = path.resolve(
    String(STORAGE_NFS_PATH_TEMPORAL),
    extencionArchivo.substring(1, extencionArchivo.length)
  )
  FileService.createDir(dir)
    .then(() => {
      callback(
        null,
        path.resolve(
          String(STORAGE_NFS_PATH_TEMPORAL),
          extencionArchivo.substring(1, extencionArchivo.length)
        )
      )
    })
    .catch((error) => callback(error))
}

export const validarCantidadDeArchivos = (
  archivos: Array<Express.Multer.File>
) => {
  if (archivos.length > cantidadMaximaArchivos) {
    throw new PreconditionFailedException(
      `Solo se permite subir un máximo de ${cantidadMaximaArchivos} archivos.`
    )
  }
}

export const verificarTipoArchivo = async (
  archivo: {
    originalname: string
    mimetype: string
    path: string
    size: number /** Size of the file in bytes. */
  },
  idRolUsuarioAuditoria: string | undefined,
  origen: OrigenUploadFile,
  tipo: UploadExtension,
  configArchivo?: {
    cantidad: number
    tamanioMaximoBytes: number
  } | null
): Promise<{
  formatoValido: boolean
  tamanioValido: boolean
  mensaje: string
}> => {
  const { fileTypeFromFile } = await import('file-type')

  const tipoOfMimeType = archivo.mimetype.split('/')[1]

  logger.info('Verificando tipo de archivo', {
    parametros: { archivo, idRolUsuarioAuditoria, origen, tipo, configArchivo },
    tipoOfMimeType,
  })

  let formatoValido = true
  let tamanioValido = true
  let mensaje: string

  // 1RA VERIFICAR TAMAÑO DE ARCHIVO SEGÚN CONFIGURACIÓN
  // Obtener la configuración correspondiente al origen
  const config = configPorOrigen(idRolUsuarioAuditoria)[origen]
  const tamanioMaximoFile = configArchivo?.tamanioMaximoBytes
    ? configArchivo.tamanioMaximoBytes
    : config?.tamanioMaximo
  if (config && archivo.size > tamanioMaximoFile) {
    tamanioValido = false
    const tamanioMaximoMB = UtilService.convertBytesToMB(tamanioMaximoFile)
    mensaje = `El archivo ${archivo.originalname} supera el tamaño permitido de ${tamanioMaximoMB} MB`
    return { formatoValido, tamanioValido, mensaje }
  }

  // 2DA VERIFICAR TIPO DE ARCHIVO SI ES PERMITIDO POR ORIGEN
  const extensionPermitidaOrigen = extensionesFilePermitidaPorOrigen()[origen]
  if (!extensionPermitidaOrigen.includes(tipo)) {
    formatoValido = false
    mensaje = `El tipo de archivo ${tipo} no es permitido`
    return { formatoValido, tamanioValido, mensaje }
  }

  // 3RA Obtener el tipo de archivo mediante su contenido
  const archivoMimeType = await fileTypeFromFile(archivo.path)
  if (!archivoMimeType) {
    formatoValido = false
    mensaje = 'Ocurrió un error en la verificación del tipo de archivo'
    return { formatoValido, tamanioValido, mensaje }
  }

  // 4TA Verificar si el tipo de archivo es permitido según el número mágico
  const allowedMimeTypes: string[] = FILE_TYPE_TYPES
  if (!allowedMimeTypes.includes(archivoMimeType.ext)) {
    formatoValido = false
    mensaje = `El tipo de archivo ${tipo} no es permitido`
    return { formatoValido, tamanioValido, mensaje }
  }

  // 5TA Comparar el tipo de archivo esperado con el tipo del archivo real
  const tipoEsperadoNormalizado = normalizarTipo(tipo)
  const mimeTypeNormalizado = archivoMimeType.mime.toLowerCase()
  const archivoMimeTypeNormalizado = archivo.mimetype.toLowerCase()

  formatoValido =
    mimeTypeNormalizado === archivoMimeTypeNormalizado &&
    tipoOfMimeType === tipoEsperadoNormalizado
  mensaje = `El archivo ${archivo.originalname || ''} no tiene un formato válido o está dañado`

  return { formatoValido, tamanioValido, mensaje }
}

export const verificarArchivos = async (
  archivos: Array<{
    originalname: string
    mimetype: string
    path: string
    filename: string
    size: number
  }>,
  origen: OrigenUploadFile,
  tipo: UploadExtension,
  eliminarSiExisteError = true,
  configArchivo: {
    cantidad: number
    tamanioMaximoBytes: number
  } | null,
  rolAuditoria?: string
) => {
  // VALIDACIÓN POR DOCUMENTO EXISTENTE
  if (configArchivo && archivos.length > configArchivo.cantidad) {
    throw new PreconditionFailedException(
      `Solo se permite subir un máximo de ${configArchivo.cantidad} archivos.`
    )
  }

  for (const archivo of archivos) {
    const { formatoValido, mensaje, tamanioValido } =
      await verificarTipoArchivo(
        archivo,
        rolAuditoria,
        origen,
        tipo,
        configArchivo
      )

    if (!formatoValido || !tamanioValido) {
      // eliminamos todos los archivos subidos si es que falla alguno
      for (const archivo of archivos) {
        const rutaExtension = extname(archivo.filename).split('.').pop()
        const rutaStorage = path.resolve(
          String(STORAGE_NFS_PATH_TEMPORAL),
          `${rutaExtension}/${archivo.filename}`
        )
        if (eliminarSiExisteError) {
          logger.debug('Eliminando archivo temporal por formato inválido', {
            archivo: archivo.originalname,
            path: rutaStorage,
            formatoValido: formatoValido,
            mensaje: mensaje,
            tamanioValido: tamanioValido,
          })

          await FileService.removeFile(rutaStorage).catch((err) =>
            logger.error(err)
          )
        }
      }

      if (mensaje) {
        throw new PreconditionFailedException(`${mensaje}`)
      }

      throw new PreconditionFailedException(
        `El archivo ${archivo.originalname} no tiene un formato válido o está dañado`
      )
    }
  }
}

export const sha256 = (base64) => {
  return createHash('sha256').update(base64).digest('hex')
}

const normalizarTipo = (tipo: string): string => {
  const tipoNormalizado = tipo.toLowerCase()

  // Extensiones asociadas al tipo MIME "image/jpeg"
  const extensionesJPEG = ['jpg', 'jpeg', 'jpe']
  if (extensionesJPEG.includes(tipoNormalizado)) {
    return 'jpeg' // Normalizar a "jpeg"
  }

  return tipoNormalizado
}
