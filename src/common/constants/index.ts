// swagger config
import dotenv from 'dotenv'
import path from 'path'
import { UtilService } from '../lib/util.service'
import { ParamClasificacion } from './parametro.enum'

dotenv.config()

export const SWAGGER_API_ROOT = 'api/docs'
export const SWAGGER_API_NAME = 'Backend - Sistema de Correspondencia Londra'
export const SWAGGER_API_DESCRIPTION =
  'Documentación Backend - Sistema de Correspondencia Londra'
export const SWAGGER_API_CURRENT_VERSION = '1.0'

export const SWAGGER_NIDO_API_ROOT = 'api/nido/docs'
export const SWAGGER_NIDO_API_NAME =
  'Backend - Sistema de Correspondencia Londra'
export const SWAGGER_NIDO_API_DESCRIPTION =
  'Documentación Servicios Externos - Sistema de Correspondencia Londra'
export const SWAGGER_NIDO_API_CURRENT_VERSION = '1.0'

export enum Status {
  CREATE = 'CREADO',
  ACTIVE = 'ACTIVO',
  INACTIVE = 'INACTIVO',
  PENDING = 'PENDIENTE',
  BAJA = 'BAJA',
}

export enum Order {
  ASC = 'ASC',
  DESC = 'DESC',
}

export enum TipoDocumento {
  CI = 'CI',
  CIE = 'CIE',
}

export enum Genero {
  MASCULINO = 'M',
  FEMENINO = 'F',
  OTRO = 'OTRO',
}

export enum Transaccion {
  CREAR = 'CREAR',
  ACTUALIZAR = 'ACTUALIZAR',
}

export const USUARIO_SISTEMA = '1'
export const USUARIO_NORMAL = '0'
export const REGIONAL_CERO = '1'
export const GESTOR_CORRESPONDENCIA_CERO = '1'
export const VENTANILLA_DIGITAL = '1'

export const ENTIDAD_CERO = '1'
export const ID_PLANTILLA_DOCUMENTO_EXTERNO_DIGITAL = '1'
export const ID_PLANTILLA_DOCUMENTO_EXTERNO_PRESENCIAL = '2'

export const STORAGE_NFS_PATH_ADJUNTOS = `${UtilService.obtenerUrl(process.env.STORAGE_NFS_PATH)}adjuntos/`

export const STORAGE_NFS_PATH_DOCUMENTOS = `${UtilService.obtenerUrl(process.env.STORAGE_NFS_PATH)}documentos/`

export const STORAGE_NFS_PATH_TEMPORAL = `${UtilService.obtenerUrl(process.env.STORAGE_NFS_PATH)}temporal/`

export const STORAGE_NFS_PATH_LOGO_ENTIDAD = `${UtilService.obtenerUrl(process.env.STORAGE_NFS_PATH)}entidad/`

export const STORAGE_NFS_PATH_FOTO_PERFIL = `${UtilService.obtenerUrl(process.env.STORAGE_NFS_PATH)}foto_perfil/`

export const STORAGE_NFS_PATH_IMAGE_HTML = `${UtilService.obtenerUrl(process.env.STORAGE_NFS_PATH)}image_html/`

export const FILE_TYPE_TYPES = ['pdf', 'png', 'jpg', 'jpeg', 'csv']

export const EJS_TEMPLATES_PATH = path.resolve(__dirname, '../../templates')
export const PUBLIC_PATH = path.resolve(__dirname, '../../../public')

export enum ProveidosFijos {
  VENTANILLA_DIGITAL = 'Solicitud ingresada por Ventanilla Digital',
  TRANSFERENCIA_HOJA_RUTA = 'Hoja de ruta transferida por el sistema.',
  DOCUMENTO_ENVIO_CANCELADO_POR_EL_SISTEMA = 'Se canceló el envío del documento por el sistema.',
  DOCUMENTO_ENVIO_CANCELADO_POR_USUARIO_INTERINO = 'Se canceló el envío del documento por el usuario interino.',
  DOCUMENTO_ENVIO_CANCELADO_POR_USUARIO_TITULAR = 'Se canceló el envío del documento por el usuario titular.',
}

export const CANTIDAD_SOLICITUDES_ANULADAS_POR_DIA = 2
export const CANTIDAD_MAXIMA_SOLICITUDES_BORRADOR_PARA_VDIGITAL = 1

export enum WorkersEnum {
  CRONJOB = 'CRONJOB',
}

export enum cronQueuesEnum {
  CARGOS_COMISIONES = 'CRON_CARGOS_COMISIONES',
  ENTIDADES_NIDO = 'CRON_ENTIDADES_NIDO',
  ARCHIVOS_TEMPORALES = 'CRON_ARCHIVOS_TEMPORALES',
}

export const DATE_DISABLED = new Date(
  Date.now() + 100 * 365 * 24 * 60 * 60 * 1000
)

export const SIGLA_CITE_HOJA_RUTA_DIGITAL = 'HRD'
export const SIGLA_CITE_HOJA_RUTA_FISICO = 'HRF'
export const SIGLA_CITE_HOJA_RUTA_API = 'HRE'
export const SIGLA_CITE_HOJA_RUTA = 'HR'

export const SIGLAS_RESERVADAS = [
  SIGLA_CITE_HOJA_RUTA_DIGITAL,
  SIGLA_CITE_HOJA_RUTA_FISICO,
  SIGLA_CITE_HOJA_RUTA_API,
  SIGLA_CITE_HOJA_RUTA,
]

export const LIMITE_OPCIONES_SELECT = 50

export const SEPARADOR_CITES = '/'
export const MENSAJE_HOJA_RUTA_SIN_CITE = 'NUEVA HOJA DE RUTA'
export const MENSAJE_DOCUMENTO_SIN_CITE = 'SIN CITE'

export const CLASIFICIACION_DOCUMENTO_VENTANILLA_DIGITAL =
  ParamClasificacion.RESERVADO

export const CLASIFICIACION_DOCUMENTO_VENTANILLA_FISICA =
  ParamClasificacion.CONFIDENCIAL

export const LONGITUD_MAXIMA_NOMBRE_ENTIDAD_ORGANISMO = 255 // Afecta a nombre de entidad y organismo

export enum SistemasExternosEnum {
  APROBACIONES = 'aprobaciones',
  PLANTILLAS = 'plantillas',
  NIDO_LONDRAS = 'nido-londras',
}

export const JWT_ISSUER = 'sistema-correspondencia'
export const JWT_AUDIENCE = 'sistema-correspondencia'

export const NIDO_LONDRAS_JWT_ISSUER = 'sgce'

export const JWT_AUDIENCE_SISTEMAS_EXTERNOS = {
  [SistemasExternosEnum.APROBACIONES]: 'aprobaciones',
  [SistemasExternosEnum.PLANTILLAS]: 'plantillas',
  [SistemasExternosEnum.NIDO_LONDRAS]: NIDO_LONDRAS_JWT_ISSUER,
}

export * from './codigos-respuesta-nido-londras'

export const NOMBRE_USUARIO_SISTEMA = 'SISTEMA'
