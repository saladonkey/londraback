import { UploadExtension } from '../../application/storage/constant'
import { OrigenUploadFile } from '../../application/storage/dto/subir-archivos.dto'
import { IdRolEnum } from '../../core/authorization/rol.enum'
import { UtilService } from '../lib/util.service'

export function obtenerConfigGlobal(
  idRol?: IdRolEnum,
  origen?: OrigenUploadFile
) {
  let tamanioMaximo = UtilService.convertMBtoBytes(
    Number(process.env.LIMIT_FILE_SIZE_MB) || 10
  )
  let cantidadMaxima = Number(process.env.CANTIDAD_MAX_ARCHIVOS || 10)

  switch (idRol) {
    case IdRolEnum.VENTANILLA:
      tamanioMaximo = UtilService.convertMBtoBytes(
        Number(process.env.LIMIT_FILE_SIZE_MB_VENTANILLA) || 10
      )
      cantidadMaxima = Number(
        origen === OrigenUploadFile.VENTANILLA_DIGITAL
          ? process.env.CANTIDAD_MAX_ARCHIVOS_VENTANILLA_DIGITAL
          : process.env.CANTIDAD_MAX_ARCHIVOS_VENTANILLA_FISICA || 10
      )
      break
    case IdRolEnum.FUNCIONARIO:
      tamanioMaximo = UtilService.convertMBtoBytes(
        Number(process.env.LIMIT_FILE_SIZE_MB_FUNCIONARIO) || 10
      )
      break
    case IdRolEnum.CIUDADANO:
      tamanioMaximo = UtilService.convertMBtoBytes(
        Number(process.env.LIMIT_FILE_SIZE_MB_CIUDADANO) || 10
      )
      break
    case IdRolEnum.ENTIDAD_PUBLICA:
      tamanioMaximo = UtilService.convertMBtoBytes(
        Number(process.env.LIMIT_FILE_SIZE_MB_ENTIDAD) || 10
      )
      break
  }

  const tamanioMaximoFotoPerfil = UtilService.convertMBtoBytes(
    Number(process.env.LIMIT_FILE_SIZE_MB_LOGO_PERFIL) || 2
  )

  const tamanioMaximoLogoEntidad = UtilService.convertMBtoBytes(
    Number(process.env.LIMIT_FILE_SIZE_MB_LOGO_ENTIDAD) || 5
  )

  const tamanioMaximoImagesEditorHTML = UtilService.convertMBtoBytes(
    Number(process.env.LIMIT_FILE_SIZE_MB_EDITOR_HTML) || 5
  )

  const LIMIT_REQUEST_SIZE_MB = Number(process.env.LIMIT_REQUEST_SIZE_MB || 10)

  const resultado = {
    archivos: { tamanioMaximo, cantidadMaxima },
    fotoPerfil: { tamanioMaximo: tamanioMaximoFotoPerfil },
    logoEntidad: { tamanioMaximo: tamanioMaximoLogoEntidad },
    tamanioMaximoFilesAprobaciones: LIMIT_REQUEST_SIZE_MB,
    imagesEditorHTML: { tamanioMaximo: tamanioMaximoImagesEditorHTML },
  }
  return resultado
}

/**
 * Obtener la configuración por origen
 * @param idRol id del rol desde el cual se obtendrá la configuración
 * @returns retorna la configuración global
 */
export const configPorOrigen = (idRol?: string) => {
  const configGlobal = obtenerConfigGlobal(idRol as IdRolEnum)
  return {
    [OrigenUploadFile.FOTO_PERFIL]: {
      tamanioMaximo: configGlobal.fotoPerfil.tamanioMaximo,
      cantidadMaximaArchivos: 1,
    },
    [OrigenUploadFile.LOGO_ENTIDAD]: {
      tamanioMaximo: configGlobal.logoEntidad.tamanioMaximo,
      cantidadMaximaArchivos: 1,
    },
    [OrigenUploadFile.IMAGENES_EDITOR_HTML]: {
      tamanioMaximo: configGlobal.imagesEditorHTML.tamanioMaximo,
      cantidadMaximaArchivos: 1,
    },
    [OrigenUploadFile.NIDO_LONDRAS]: {
      tamanioMaximo: UtilService.convertMBtoBytes(
        Number(process.env.LIMIT_FILE_SIZE_MB_NIDO_LONDRAS || 10)
      ),
      cantidadMaximaArchivos: Number(
        process.env.CANTIDAD_MAX_ARCHIVOS_NIDO_LONDRAS || 10
      ),
    },
    [OrigenUploadFile.FUNCIONARIO]: {
      tamanioMaximo: UtilService.convertMBtoBytes(
        Number(process.env.LIMIT_FILE_SIZE_MB_FUNCIONARIO) || 10
      ),
      cantidadMaximaArchivos: configGlobal.archivos.cantidadMaxima,
    },
    [OrigenUploadFile.VENTANILLA]: {
      tamanioMaximo: UtilService.convertMBtoBytes(
        Number(process.env.LIMIT_FILE_SIZE_MB_VENTANILLA) || 10
      ),
      cantidadMaximaArchivos: Number(
        process.env.CANTIDAD_MAX_ARCHIVOS_VENTANILLA_FISICA || 10
      ),
    },
    [OrigenUploadFile.VENTANILLA_DIGITAL]: {
      tamanioMaximo: UtilService.convertMBtoBytes(
        Number(
          idRol === IdRolEnum.CIUDADANO
            ? process.env.LIMIT_FILE_SIZE_MB_CIUDADANO
            : process.env.LIMIT_FILE_SIZE_MB_ENTIDAD
        ) || 10
      ),
      cantidadMaximaArchivos: Number(
        process.env.CANTIDAD_MAX_ARCHIVOS_VENTANILLA_DIGITAL || 10
      ),
    },
  }
}

/**
 * Obtener las extensiones permitidas por origen
 * @returns extensiones permitidas por origen
 */
export const extensionesFilePermitidaPorOrigen = () => {
  return {
    [OrigenUploadFile.FOTO_PERFIL]: [
      UploadExtension.PNG,
      UploadExtension.JPG,
      UploadExtension.JPEG,
    ],
    [OrigenUploadFile.LOGO_ENTIDAD]: [
      UploadExtension.PNG,
      UploadExtension.JPG,
      UploadExtension.JPEG,
    ],
    [OrigenUploadFile.IMAGENES_EDITOR_HTML]: [
      UploadExtension.PNG,
      UploadExtension.JPG,
      UploadExtension.JPEG,
    ],
    [OrigenUploadFile.NIDO_LONDRAS]: [UploadExtension.PDF],
    [OrigenUploadFile.FUNCIONARIO]: [UploadExtension.PDF],
    [OrigenUploadFile.VENTANILLA]: [UploadExtension.PDF],
    [OrigenUploadFile.VENTANILLA_DIGITAL]: [UploadExtension.PDF],
  }
}
