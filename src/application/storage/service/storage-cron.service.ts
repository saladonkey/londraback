import { Injectable } from '@nestjs/common'
import { Cron } from '@nestjs/schedule'
import { BaseService } from '../../../common/base'
import {
  cronQueuesEnum,
  DATE_DISABLED,
  STORAGE_NFS_PATH_TEMPORAL,
  WorkersEnum,
} from '../../../common/constants'
import { WorkerInstance } from '../../../core/worker/worker-instance.dto'
import { Queue } from 'bullmq'
import { InjectQueue } from '@nestjs/bullmq'
import { FileService } from '../../../common/lib/file.service'
import path from 'path'
import dayjs from 'dayjs'
import { v4 as uuid } from 'uuid'

@Injectable()
export class StorageCronService extends BaseService {
  constructor(@InjectQueue(WorkersEnum.CRONJOB) private workerQueue: Queue) {
    super()
  }

  @Cron(process.env.ELIMINAR_ARCHIVOS_TEMPORALES || DATE_DISABLED)
  async eliminarContenidoTemporal() {
    const jobId = `jobId_${cronQueuesEnum.ARCHIVOS_TEMPORALES}`
    const taskId = uuid()
    const workerInstance: WorkerInstance = {
      method: this.eliminarArchivosTemporales.name,
      payload: { jobId, taskId },
    }
    try {
      await this.workerQueue.add(
        cronQueuesEnum.ARCHIVOS_TEMPORALES,
        workerInstance,
        { jobId }
      )
    } catch (error) {
      this.logger.error(error)
      this.logger.auditError('cronjob', 'Error al adicionar el job a la cola', {
        payload: workerInstance.payload,
        error,
      })
    }
  }

  async eliminarArchivosTemporales(payload: { jobId: string; taskId: string }) {
    this.logger.auditInfo('cronjob', `Eliminando archivos temporales`, {
      payload,
    })

    try {
      const pathTemporalExist = await FileService.existDirectory(
        STORAGE_NFS_PATH_TEMPORAL
      )
      if (!pathTemporalExist) {
        this.logger.auditInfo(
          'cronjob',
          'No se encontró la carpeta temporal.',
          { payload }
        )
        return
      }

      const eliminarArchivos = async (ruta: string) => {
        const archivos = await FileService.readdir(ruta)
        await Promise.all(
          archivos.map(async (archivo) => {
            const pathArchivo = path.resolve(ruta, archivo)
            try {
              const stats = await FileService.stat(pathArchivo)
              if (stats.isFile()) {
                const fechaCreacion = FileService.getCreationDate(stats)
                const fechaActual = dayjs()
                const horasLimite =
                  Number(
                    process.env.ELIMINAR_ARCHIVOS_TEMPORALES_PASADO_HORAS
                  ) || 24

                if (fechaCreacion && dayjs(fechaCreacion).isValid()) {
                  const tiempoPasado = fechaActual.diff(dayjs(fechaCreacion))
                  if (tiempoPasado > horasLimite * 60 * 60 * 1000) {
                    await FileService.removeFile(pathArchivo)
                    this.logger.auditInfo(
                      'cronjob',
                      `Archivo temporal ELIMINADO: ${pathArchivo}`,
                      { payload }
                    )
                  }
                } else {
                  this.logger.auditError(
                    'cronjob',
                    `Fecha de creación inválida: ${pathArchivo}`,
                    { payload }
                  )
                }
              }
            } catch (error) {
              this.logger.auditError(
                'cronjob',
                `Error al acceder al archivo ${pathArchivo}: ${error.message}`,
                { payload }
              )
            }
          })
        )
      }

      // Eliminar archivos directamente en la carpeta temporal
      await eliminarArchivos(STORAGE_NFS_PATH_TEMPORAL)

      // Eliminar archivos en subcarpetas
      const carpetas = (
        await FileService.readdir(STORAGE_NFS_PATH_TEMPORAL)
      ).filter(async (carpeta) => {
        const pathCarpeta = path.resolve(STORAGE_NFS_PATH_TEMPORAL, carpeta)
        const stats = await FileService.stat(pathCarpeta)
        return stats.isDirectory()
      })

      await Promise.all(
        carpetas.map(async (carpeta) => {
          const pathCarpeta = path.resolve(STORAGE_NFS_PATH_TEMPORAL, carpeta)
          await eliminarArchivos(pathCarpeta)
        })
      )
    } catch (error) {
      this.logger.auditError(
        'cronjob',
        `Error en el proceso de eliminación de archivos temporales: ${error.message}`,
        { payload }
      )
    }
  }
}
