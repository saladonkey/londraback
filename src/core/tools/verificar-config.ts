import dotenv from 'dotenv'
import { stdoutWrite } from '../logger/tools'
import { COLOR } from '../logger/constants'
import { JWT_AUDIENCE, NIDO_LONDRAS_JWT_ISSUER } from '../../common/constants'
import { JwtService } from '@nestjs/jwt'

dotenv.config()

type VerificationFunction = () => void

/**
 * Función principal para verificar la configuración de las variables de entorno
 * y lanzar excepciones si alguna verificación falla.
 * @throws {Error} Si alguna verificación falla, se lanza una excepción con un mensaje de error.
 * @returns {void}
 */
export default function verificarConfig() {
  const verifications: VerificationFunction[] = [
    verificarConfigCantidadArchivos,
    verificarConfigFileSize,
    entornoDemoDeshabilitado,
    keyImagesHTMLSinValor,
    verificarConfigArchivosTemporales,
    verificarLimitRequestSize,
    () => verificarTokenLondra(false),
  ]

  verifications.forEach((verification) => verification())
}

const mensajeExito = `${COLOR.GREEN}✔${COLOR.RESET} `

/**
 * Muestra un mensaje de error y lanza una excepción
 * @param message Mensaje de error detallado
 */
const throwConfigError = (message: string) => {
  stdoutWrite(`${COLOR.RESET}\n`)
  stdoutWrite(`${COLOR.RED}\n`)
  process.stdout.write(`[VERIFICAR CONFIGURACIÓN .ENV] ${message}`)
  process.exit(1)
}

/**
 * Verifica que los valores específicos no excedan un valor máximo general
 * @param generalValue Valor máximo general
 * @param specificValues Objeto con valores específicos a verificar
 * @param configName Nombre de la configuración para mensajes
 */
const verifyMaxValues = (
  generalValue: {
    valor: number
    nombre: string
  },
  specificValues: Record<string, number>,
  configName: string
) => {
  const exceedingValues = Object.entries(specificValues)
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    .filter(([_, value]) => value > generalValue.valor)
    .map(([name, value]) => `- ${name} (${value})`)

  if (exceedingValues.length > 0) {
    throwConfigError(`
      Configuración incorrecta de ${configName}.
      
      Las siguientes variables tienen un valor superior al máximo permitido (${generalValue.nombre}: ${generalValue.valor}):
      
      ${exceedingValues.join('\n      ')}
      
      Por favor, ajuste las variables de entorno correspondientes.\n
    `)
  }

  stdoutWrite(
    `${mensajeExito} Configuración ${configName} verificada correctamente.\n`
  )
}

const verificarConfigCantidadArchivos = () => {
  const general = Number(process.env.CANTIDAD_MAX_ARCHIVOS)
  const specific = {
    CANTIDAD_MAX_ARCHIVOS_VENTANILLA_DIGITAL: Number(
      process.env.CANTIDAD_MAX_ARCHIVOS_VENTANILLA_DIGITAL
    ),
    CANTIDAD_MAX_ARCHIVOS_VENTANILLA_FISICA: Number(
      process.env.CANTIDAD_MAX_ARCHIVOS_VENTANILLA_FISICA
    ),
    CANTIDAD_MAX_ARCHIVOS_NIDO_LONDRAS: Number(
      process.env.CANTIDAD_MAX_ARCHIVOS_NIDO_LONDRAS
    ),
  }

  verifyMaxValues(
    {
      nombre: 'CANTIDAD_MAX_ARCHIVOS',
      valor: general,
    },
    specific,
    'cantidad de archivos'
  )
}

const verificarConfigFileSize = () => {
  const general = Number(process.env.LIMIT_FILE_SIZE_MB)
  const specific = {
    LIMIT_FILE_SIZE_MB_VENTANILLA: Number(
      process.env.LIMIT_FILE_SIZE_MB_VENTANILLA
    ),
    LIMIT_FILE_SIZE_MB_FUNCIONARIO: Number(
      process.env.LIMIT_FILE_SIZE_MB_FUNCIONARIO
    ),
    LIMIT_FILE_SIZE_MB_CIUDADANO: Number(
      process.env.LIMIT_FILE_SIZE_MB_CIUDADANO
    ),
    LIMIT_FILE_SIZE_MB_ENTIDAD: Number(process.env.LIMIT_FILE_SIZE_MB_ENTIDAD),
    LIMIT_FILE_SIZE_MB_NIDO_LONDRAS: Number(
      process.env.LIMIT_FILE_SIZE_MB_NIDO_LONDRAS
    ),
    LIMIT_FILE_SIZE_MB_LOGO_PERFIL: Number(
      process.env.LIMIT_FILE_SIZE_MB_LOGO_PERFIL
    ),
    LIMIT_FILE_SIZE_MB_LOGO_ENTIDAD: Number(
      process.env.LIMIT_FILE_SIZE_MB_LOGO_ENTIDAD
    ),
    LIMIT_FILE_SIZE_MB_EDITOR_HTML: Number(
      process.env.LIMIT_FILE_SIZE_MB_EDITOR_HTML
    ),
  }

  verifyMaxValues(
    {
      nombre: 'LIMIT_FILE_SIZE_MB',
      valor: general,
    },
    specific,
    'tamaño máximo de archivo'
  )
}

const entornoDemoDeshabilitado = () => {
  const entorno = process.env.NODE_ENV
  const demoHabilitado = process.env.DEMO_HABILITADO

  if (entorno === 'production' && demoHabilitado === 'true') {
    throwConfigError(`
      La configuración para realizar pruebas se encuentra habilitado.
      Por favor, verifique la configuración de las variables de entorno.

      - NODE_ENV: ${entorno}
      - DEMO_HABILITADO: ${demoHabilitado} **\n
    `)
  }

  stdoutWrite(`${mensajeExito} Configuración entorno pruebas deshabilitado.\n`)
}

const keyImagesHTMLSinValor = () => {
  const valor = (process.env.IMAGENES_HTML_KEY || '')
    .trim()
    .replace(/['"\s]/g, '')

  if (!valor) {
    throwConfigError(`
      La variable de entorno IMAGENES_HTML_KEY no tiene un valor válido.
      Por favor, verifique la configuración de las variables de entorno.\n
    `)
  }

  stdoutWrite(
    `${mensajeExito} Configuración de IMAGENES_HTML_KEY verificada correctamente.\n`
  )
}

const verificarConfigArchivosTemporales = () => {
  const horasPasado = Number(
    process.env.ELIMINAR_ARCHIVOS_TEMPORALES_PASADO_HORAS || 0
  )

  if (horasPasado < 1) {
    throwConfigError(`
      ELIMINAR_ARCHIVOS_TEMPORALES_PASADO_HORAS debe tener un valor mínimo de 1.
      Valor actual: ${horasPasado}\n
    `)
  }

  stdoutWrite(
    `${mensajeExito} Configuración de ELIMINAR_ARCHIVOS_TEMPORALES_PASADO_HORAS verificada correctamente.\n`
  )
}

const verificarLimitRequestSize = () => {
  const limitRequestSizeMb = Number(process.env.LIMIT_REQUEST_SIZE_MB)
  const limitFileSizeMb = Number(process.env.LIMIT_FILE_SIZE_MB)

  if (limitRequestSizeMb < limitFileSizeMb) {
    throwConfigError(`
      LIMIT_REQUEST_SIZE_MB no puede ser menor que LIMIT_FILE_SIZE_MB.

      - LIMIT_REQUEST_SIZE_MB: ${limitRequestSizeMb}
      - LIMIT_FILE_SIZE_MB: ${limitFileSizeMb}\n
    `)
  }

  stdoutWrite(
    `${mensajeExito} Configuración de LIMIT_REQUEST_SIZE_MB verificada correctamente.\n`
  )
}

const verificarTokenLondra = (mostrarError: boolean) => {
  if (!process.env.NIDO_LONDRAS_TOKEN) {
    stdoutWrite(
      `${COLOR.RED}✘${COLOR.RESET}  NIDO_LONDRAS_TOKEN no está definido.\n`
    )
    if (mostrarError) {
      throwConfigError(`
        NIDO_LONDRAS_TOKEN no está definido.
        Por favor, verifique la configuración de las variables de entorno.\n
      `)
    }
    return
  }
  const nidoLondrasToken = String(process.env.NIDO_LONDRAS_TOKEN)

  const jwtService = new JwtService()
  const decode = jwtService.decode(nidoLondrasToken)

  const esValido =
    decode &&
    typeof decode === 'object' &&
    decode.iss === JWT_AUDIENCE &&
    decode.aud === NIDO_LONDRAS_JWT_ISSUER

  if (!esValido) {
    stdoutWrite(
      `${COLOR.RED}✘${COLOR.RESET}  NIDO_LONDRAS_TOKEN no es un token válido.\n`
    )
    if (mostrarError) {
      throwConfigError(`
      NIDO_LONDRAS_TOKEN no es un token válido.
      DECODE = \n${JSON.stringify(decode, null, 2)}\n
    `)
    }
  }

  stdoutWrite(
    `${mensajeExito} Configuración de NIDO_LONDRAS_TOKEN verificada correctamente.\n`
  )
}
