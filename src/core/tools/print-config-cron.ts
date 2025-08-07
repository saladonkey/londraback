import dotenv from 'dotenv'
import { LoggerService } from '../logger'
import { COLOR } from '../logger/constants'
import { stdoutWrite } from '../logger/tools'
import { CronExpressionParser } from 'cron-parser'
import dayjs from 'dayjs'
import cronstrue from 'cronstrue'
import 'cronstrue/locales/es' // Texto en español
import { cronQueuesEnum } from '../../common/constants'

dotenv.config()
const logger = LoggerService.getInstance()

export function printConfigCronJobs() {
  const configCronCargos = obtenerProximaEjecucionCron(
    process.env.VERIFICAR_CARGO_EXPIRADO || '',
    'Verificar cargos'
  )

  const configCronEliminarArchivosTMP = obtenerProximaEjecucionCron(
    process.env.ELIMINAR_ARCHIVOS_TEMPORALES || '',
    'Archivos temporales'
  )

  const configCronNidoEntidades = obtenerProximaEjecucionCron(
    process.env.NIDO_LONDRAS_CRON_SINCRONIZAR_ENTIDADES || '',
    'Sincronizar entidades [NIDO]'
  )

  logger.audit('cronjob', `jobId_${cronQueuesEnum.CARGOS_COMISIONES}`, {
    proximaEjecucion: configCronCargos.proximaEjecucion,
    periodoEjecucion: configCronCargos.periodoEjecucion,
  })

  logger.audit('cronjob', `jobId_${cronQueuesEnum.ARCHIVOS_TEMPORALES}`, {
    proximaEjecucion: configCronEliminarArchivosTMP.proximaEjecucion,
    periodoEjecucion: configCronEliminarArchivosTMP.periodoEjecucion,
  })

  logger.audit('cronjob', `jobId_${cronQueuesEnum.ENTIDADES_NIDO}`, {
    proximaEjecucion: configCronNidoEntidades.proximaEjecucion,
    periodoEjecucion: configCronNidoEntidades.periodoEjecucion,
  })

  stdoutWrite(`${COLOR.RESET}\n`)
}

/**
 * Función para obtener la próxima ejecución de un cron
 * @param cronExpression
 * @param nameCron
 */
const obtenerProximaEjecucionCron = (
  cronExpression: string,
  nameCron: string
) => {
  try {
    const interval = CronExpressionParser.parse(cronExpression)
    const nextExecution = interval.next().toString()
    const proximaEjecucion = dayjs(nextExecution).format('DD/MM/YYYY HH:mm:ss')
    const periodoEjecucion = cronToText(cronExpression)
    return {
      mensaje: `${nameCron}: ${proximaEjecucion} - ${periodoEjecucion}`,
      proximaEjecucion,
      periodoEjecucion,
    }
  } catch (err) {
    return {
      error: `[ERROR]:: No se pudo obtener la información del cron: ${nameCron} - ${cronExpression}`,
    }
  }
}

/**
 * Función para convertir una expresión cron a texto
 * @param cronExpression
 */
function cronToText(cronExpression: string) {
  try {
    return cronstrue.toString(cronExpression, {
      locale: 'es',
      verbose: true,
    })
  } catch (err) {
    return `${COLOR.RED}Expresión cron inválida`
  }
}
