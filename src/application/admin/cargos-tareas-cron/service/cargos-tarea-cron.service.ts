import { Inject, Injectable } from '@nestjs/common'
import { BaseService } from '../../../../common/base'
import { Cron } from '@nestjs/schedule'
import {
  cronQueuesEnum,
  DATE_DISABLED,
  USUARIO_SISTEMA,
  WorkersEnum,
} from '../../../../common/constants'
import { UsuarioCargoService } from '../../cargos/service'
import { TransferenciaService } from '../../transferencias/service/transfrencias.service'
import { InjectQueue } from '@nestjs/bullmq'
import { Queue } from 'bullmq'
import { WorkerInstance } from '../../../../core/worker/worker-instance.dto'
import { UsuarioCargoRepository } from '../../cargos/repository'
import { EntityManager } from 'typeorm'
import { ComisionUsuarioService } from '../../organismos/service'
import { UsuarioCargo } from '../../cargos/entity'
import { ComisionUsuario } from '../../organismos/entity'
import { BaseException } from '../../../../core/logger'
import { UtilService } from '../../../../common/lib/util.service'
import { v4 as uuid } from 'uuid'

@Injectable()
export class CargosTareaCronService extends BaseService {
  constructor(
    @Inject(UsuarioCargoRepository)
    private usuarioCargoRepositorio: UsuarioCargoRepository,
    private comisionUsuarioServicio: ComisionUsuarioService,
    private usuarioCargoServicio: UsuarioCargoService,
    private transferenciaServicio: TransferenciaService,
    @InjectQueue(WorkersEnum.CRONJOB) private workerQueue: Queue
  ) {
    super()
  }

  @Cron(process.env.VERIFICAR_CARGO_EXPIRADO || DATE_DISABLED)
  async verificarAsignacionCargos() {
    const jobId = `jobId_${cronQueuesEnum.CARGOS_COMISIONES}`
    const taskId = uuid()
    const workerInstance: WorkerInstance = {
      method: this.verificarAsignaciones.name,
      payload: { jobId, taskId },
    }
    try {
      await this.workerQueue.add(
        cronQueuesEnum.CARGOS_COMISIONES,
        workerInstance,
        { jobId }
      )
    } catch (error) {
      this.logger.error(error, { payload: workerInstance.payload })
      this.logger.auditError('cronjob', 'Error al adicionar el job a la cola', {
        payload: workerInstance.payload,
        error,
      })
    }
  }

  async verificarAsignaciones(payload: { jobId: string; taskId: string }) {
    await this.verificarAsignacionesCargo(payload)
    await this.verificarAsignacionComisiones(payload)
  }

  async verificarAsignacionesCargo(payload: { jobId: string; taskId: string }) {
    const uCargosParaActivar =
      await this.usuarioCargoRepositorio.buscarCargosPendientesActivacion()

    this.logger.auditInfo(
      'cronjob',
      `Asignaciones de cargo PENDIENTES: ${uCargosParaActivar.length}`,
      { payload }
    )

    let cnt = 0
    for (const uCargo of uCargosParaActivar) {
      cnt++
      try {
        this.logger.auditInfo(
          'cronjob',
          ` - Activando ${cnt}/${uCargosParaActivar.length}`,
          { payload, uCargo }
        )
        const op = async (transaction: EntityManager) => {
          await this.activarAsignacionCargo(uCargo, transaction)
        }
        await this.usuarioCargoRepositorio.runTransaction(op)
      } catch (err) {
        this.logger.error(
          new BaseException(err, {
            mensaje: 'Falló al activar la asignación de cargo',
            metadata: { payload, uCargo },
          })
        )
        this.logger.auditError(
          'cronjob',
          `Falló al activar ${cnt}/${uCargosParaActivar.length}`,
          { payload, uCargo }
        )
      }
    }
    const uCargosParaFinalizar =
      await this.usuarioCargoRepositorio.buscarCargosParaFinalizar()

    this.logger.auditInfo(
      'cronjob',
      `Asignaciones de cargo EXPIRADAS: ${uCargosParaFinalizar.length}`,
      { payload }
    )

    cnt = 0
    for (const uCargo of uCargosParaFinalizar) {
      cnt++
      try {
        this.logger.auditInfo(
          'cronjob',
          ` - Finalizando ${cnt}/${uCargosParaFinalizar.length}`,
          { payload, uCargo }
        )
        const op = async (transaction: EntityManager) => {
          await this.finalizarAsignacionCargo(uCargo, transaction)
        }
        await this.usuarioCargoRepositorio.runTransaction(op)
      } catch (err) {
        this.logger.error(
          new BaseException(err, {
            mensaje: 'Falló al finalizar la asignación de cargo',
            metadata: { payload, uCargo },
          })
        )
        this.logger.auditError(
          'cronjob',
          `Falló al finalizar la asignación de cargo ${cnt}/${uCargosParaFinalizar.length}`,
          { payload, uCargo }
        )
      }
    }
  }

  private async verificarAsignacionComisiones(payload: {
    jobId: string
    taskId: string
  }) {
    const todasComisiones =
      await this.comisionUsuarioServicio.buscarComisionesPendientesActivacion()

    this.logger.auditInfo(
      'cronjob',
      `Asignaciones de comisión PENDIENTES: ${todasComisiones.length}`,
      { payload }
    )

    let cnt = 0
    for (const uComision of todasComisiones) {
      cnt++
      try {
        this.logger.auditInfo(
          'cronjob',
          ` - Activando ${cnt}/${todasComisiones.length}`,
          { payload, uComision }
        )
        const op = async (transaction: EntityManager) => {
          await this.activarAsignacionComision(uComision, transaction)
        }
        await this.usuarioCargoRepositorio.runTransaction(op)
      } catch (err) {
        this.logger.error(
          new BaseException(err, {
            mensaje: 'Falló al activar la asignación de comisión',
            metadata: { payload, uComision },
          })
        )
        this.logger.auditError(
          'cronjob',
          `Falló al activar la asignación de comisión ${cnt}/${todasComisiones.length}`,
          { payload, uComision }
        )
      }
    }

    const comisionesAFinalizar =
      await this.comisionUsuarioServicio.buscarComisionesParaFinalizar()

    this.logger.auditInfo(
      'cronjob',
      `Asignaciones de comisión EXPIRADAS: ${comisionesAFinalizar.length}`,
      { payload }
    )

    cnt = 0
    for (const uComision of comisionesAFinalizar) {
      cnt++
      try {
        this.logger.auditInfo(
          'cronjob',
          ` - Finalizando ${cnt}/${comisionesAFinalizar.length}`,
          { payload, uComision }
        )
        const op = async (transaction: EntityManager) => {
          await this.finalizarAsignacionComision(uComision, transaction)
        }
        await this.usuarioCargoRepositorio.runTransaction(op)
      } catch (err) {
        this.logger.error(
          new BaseException(err, {
            mensaje: 'Falló al finalizar la asignación de comisión',
            metadata: { payload, uComision },
          })
        )
        this.logger.auditError(
          'cronjob',
          `Falló al finalizar la asignación de comisión ${cnt}/${comisionesAFinalizar.length}`,
          { payload, uComision }
        )
      }
    }
  }

  private async activarAsignacionComision(
    comisionUsuario: ComisionUsuario,
    transaction: EntityManager
  ) {
    await this.comisionUsuarioServicio.activarAsignacion(
      {
        idUsuario: comisionUsuario.idUsuario,
        idOrganismo: comisionUsuario.idOrganismo,
      },
      USUARIO_SISTEMA,
      transaction
    )
  }

  private async finalizarAsignacionComision(
    comisionUsuario: ComisionUsuario,
    transaction: EntityManager
  ) {
    await this.comisionUsuarioServicio.finalizarAsignacion(
      {
        idUsuario: comisionUsuario.idUsuario,
        idOrganismo: comisionUsuario.idOrganismo,
      },
      USUARIO_SISTEMA,
      transaction
    )
  }

  private async activarAsignacionCargo(
    uCargo: UsuarioCargo,
    transaction: EntityManager
  ) {
    await this.usuarioCargoServicio.activarAsignacion(
      {
        idCargo: uCargo.idCargo,
        idUsuario: uCargo.idUsuario,
      },
      USUARIO_SISTEMA,
      transaction
    )
  }

  private async finalizarAsignacionCargo(
    uCargo: UsuarioCargo,
    transaction: EntityManager
  ) {
    // Antes SE CANCELAN LAS REVISIONES PENDIENTES
    await this.cancelarEnvioDocumentosPendientesCargo(
      uCargo.idCargo,
      uCargo.idUsuario,
      USUARIO_SISTEMA,
      transaction
    )

    await this.usuarioCargoServicio.finalizarAsignacion(
      {
        idCargo: uCargo.idCargo,
        idUsuario: uCargo.idUsuario,
      },
      'CRON',
      USUARIO_SISTEMA,
      transaction
    )
  }

  private async cancelarEnvioDocumentosPendientesCargo(
    idCargo: string,
    idUsuario: string,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    // FINALIZAMOS EL PROCESO DE REVISION DE LOS DOCUMENTOS QUE TENIA EL USUARIO CON ESTE CARGO
    const documentosPendientes =
      await this.usuarioCargoRepositorio.obtenerDocumentosPendientesUsuarioCargo(
        idUsuario,
        idCargo,
        transaction
      )

    const datosPersonaAusentarse =
      await this.usuarioCargoRepositorio.buscarDatosPersona(idUsuario, idCargo)
    if (!datosPersonaAusentarse) {
      throw new Error('No se encontraron los datos de la persona')
    }
    const nombreCompletoUsuarioOrigen = UtilService.armarNombreCompleto(
      datosPersonaAusentarse.usuario.persona
    )
    if (documentosPendientes.length > 0) {
      for (const documento of documentosPendientes) {
        const nombreCompletoUsuarioDestino = UtilService.armarNombreCompleto(
          documento.usuarioPropietario.persona
        )
        await this.transferenciaServicio.finalizarProcesoRevisionDocumento(
          documento.id,
          `Las funciones del usuario ${nombreCompletoUsuarioOrigen} fueron reasignadas al usuario ${nombreCompletoUsuarioDestino}, por favor revisa los destinatarios del documento y envíalo nuevamente.`,
          usuarioAuditoria,
          transaction
        )
      }
    }
  }
}
