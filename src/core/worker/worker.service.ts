import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq'
import { Job } from 'bullmq'
import { BaseException, LoggerService } from '../logger'
import { WorkerInstance } from './worker-instance.dto'
import { cronQueuesEnum, WorkersEnum } from '../../common/constants'
import { CargosTareaCronService } from '../../application/admin/cargos-tareas-cron/service/cargos-tarea-cron.service'
import { DestinatarioService } from '../../application/admin/destinatarios/service'
import { StorageCronService } from '../../application/storage/service'

const logger = LoggerService.getInstance()

@Processor(WorkersEnum.CRONJOB)
export class WorkerService extends WorkerHost {
  constructor(
    private cargosTareaCronServicio: CargosTareaCronService,
    private destinatarioService: DestinatarioService,
    private storageCronService: StorageCronService
  ) {
    super()
  }

  async process(job: Job<WorkerInstance, unknown, string>) {
    const { method, payload } = job.data
    const { id, name } = job
    try {
      logger.auditInfo('cronjob', `${name} :: ${method} - ejecutando`, {
        payload,
      })
      if (name === cronQueuesEnum.CARGOS_COMISIONES) {
        const processResult = payload
          ? await this.cargosTareaCronServicio[method](payload)
          : await this.cargosTareaCronServicio[method]()

        return { processResult, jobId: id }
      }
      if (name === cronQueuesEnum.ENTIDADES_NIDO) {
        const processResult = payload
          ? await this.destinatarioService[method](payload)
          : await this.destinatarioService[method]()

        return { processResult, jobId: id }
      }

      if (name === cronQueuesEnum.ARCHIVOS_TEMPORALES) {
        const processResult = payload
          ? await this.storageCronService[method](payload)
          : await this.storageCronService[method]()

        return { processResult, jobId: id }
      }
      return
    } catch (err) {
      const errorInfo = new BaseException(err, {
        mensaje:
          'Ocurrió un error en uno de los métodos ejecutados por el CRON',
        metadata: { cronjob: { jobId: id, name, method } },
      })
      logger.error(errorInfo, { jobId: id, taskId: payload.taskId })
      throw errorInfo
    }
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job<WorkerInstance, unknown, string>) {
    const { method, payload } = job.data
    const { name } = job
    logger.auditInfo('cronjob', `${name} :: ${method} - completado`, {
      payload,
    })
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job<WorkerInstance, unknown, string>) {
    const { method, payload } = job.data
    const { name, failedReason } = job
    logger.auditError(
      'cronjob',
      `${name} :: ${method} - finalizó con un error`,
      { payload, failedReason }
    )
  }
}
