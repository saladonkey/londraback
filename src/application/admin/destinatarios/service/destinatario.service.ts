import {
  BadRequestException,
  ConflictException,
  Inject,
  NotFoundException,
  PreconditionFailedException,
} from '@nestjs/common'
import { BaseService } from '../../../../common/base'
import { EntityManager } from 'typeorm'
import { Messages } from '../../../../common/constants/response-messages'
import { DestinatarioEstado } from '../constant'
import { AdminDestinatarioRepository } from '../repository/admin-destinatario.repository'
import { CrearActualizarDestinatariosDto } from '../dto'
import { FiltrosDestinatarioDto } from '../dto/filtro-destinatario.dto'
import { ParamTipoDestinatario } from '../../../../common/constants/parametro.enum'
import { NidoLondrasService } from '../../../../core/external-services/nido-londras/nido-londras.service'
import { Cron } from '@nestjs/schedule'
import {
  cronQueuesEnum,
  DATE_DISABLED,
  USUARIO_SISTEMA,
  WorkersEnum,
} from '../../../../common/constants'
import { WorkerInstance } from '../../../../core/worker/worker-instance.dto'
import { InjectQueue } from '@nestjs/bullmq'
import { Queue } from 'bullmq'
import { BaseException } from '../../../../core/logger'
import { v4 as uuid } from 'uuid'
import { EntidadService } from '../../entidades/service'

export class DestinatarioService extends BaseService {
  constructor(
    @Inject(AdminDestinatarioRepository)
    private destinatarioRepositorio: AdminDestinatarioRepository,
    private entidadServicio: EntidadService,
    private nidoLondrasService: NidoLondrasService,
    @InjectQueue(WorkersEnum.CRONJOB)
    private workerQueue: Queue
  ) {
    super()
  }

  private validarDatosDestinatario = async (
    datos: CrearActualizarDestinatariosDto
  ) => {
    const { tipo, cargo, idEntidadGobBo, nombreEntidad } = datos
    switch (tipo) {
      case ParamTipoDestinatario.ENTIDAD_PUBLICA: {
        if (!cargo || cargo.length < 3) {
          throw new BadRequestException(
            'El cargo es obligatorio para una entidad pública y debe tener al menos 3 caracteres.'
          )
        }
        if (!idEntidadGobBo) {
          throw new BadRequestException(
            'El ID de la entidad gubernamental es obligatorio para una entidad pública.'
          )
        }
        if (!nombreEntidad || nombreEntidad.length < 3) {
          throw new BadRequestException(
            'El nombre de la entidad es obligatorio para una entidad pública y debe tener al menos 3 caracteres.'
          )
        }

        // VERIFICAMOS QUE LA ENTIDAD NO SEA LA MISMA QUE SE ENCUENTRA CONFIGURADA EN EL SISTEMA
        const entidadConfigurada =
          await this.entidadServicio.buscarEntidadConfigurada()
        if (entidadConfigurada?.idEntidadGobBo === idEntidadGobBo) {
          throw new PreconditionFailedException(
            'No es posible crear un destinatario que pertenezca a la misma entidad del sistema.'
          )
        }

        break
      }

      case ParamTipoDestinatario.ENTIDAD_PRIVADA:
        if (!cargo || cargo.length < 3) {
          throw new BadRequestException(
            'El cargo es obligatorio para una entidad privada y debe tener al menos 3 caracteres'
          )
        }
        if (!nombreEntidad || nombreEntidad.length < 3) {
          throw new BadRequestException(
            'El nombre de la entidad es obligatorio para una entidad privada y debe tener al menos 3 caracteres'
          )
        }
        break

      case ParamTipoDestinatario.PERSONA_NATURAL:
        break

      default:
        throw new BadRequestException('Tipo de persona no válido')
    }
  }

  async crearDestinatario(
    datos: CrearActualizarDestinatariosDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    // VALIDACIONES
    const destinatarioRepetido =
      await this.destinatarioRepositorio.buscarNombre(datos.nombre)

    if (destinatarioRepetido) {
      throw new ConflictException(
        'Ya existe un destinatario con el mismo nombre'
      )
    }
    await this.validarDatosDestinatario(datos)

    const datosValidados = await this.armarDatosDestinatario(datos)

    const op = async (transaction: EntityManager) => {
      // OPERACIONES
      return await this.destinatarioRepositorio.crear(
        {
          ...datosValidados,
          habilitadoEnNido:
            datos.tipo === ParamTipoDestinatario.ENTIDAD_PUBLICA ? false : null,
        },
        usuarioAuditoria,
        transaction
      )
    }

    const creacion = transaction
      ? await op(transaction)
      : await this.destinatarioRepositorio.runTransaction(op)

    // Verificar si está activo en Nido de Londras
    if (datos.tipo === ParamTipoDestinatario.ENTIDAD_PUBLICA) {
      try {
        const destinatariosSincronizar =
          await this.nidoLondrasService.listarEntidades(datos.idEntidadGobBo)
        if (!destinatariosSincronizar?.length) {
          throw new NotFoundException(Messages.DESTINATARIOS_NOT_FOUND)
        }
        const destinatarioSincronizar = destinatariosSincronizar.find(
          (d) => d.id === datos.idEntidadGobBo
        )
        if (destinatarioSincronizar) {
          await this.destinatarioRepositorio.actualizarEnNido(
            creacion.id,
            usuarioAuditoria,
            true,
            transaction
          )
        }
      } catch (error) {
        this.logger.error(error)
      }
    }

    return creacion
  }

  async listar(paginacionQueryDto: FiltrosDestinatarioDto) {
    return await this.destinatarioRepositorio.listar(paginacionQueryDto)
  }

  async listarEntidades() {
    const entidades = await this.destinatarioRepositorio.listarEntidades()
    return entidades.map((entidad, index) => ({
      key: index,
      value: entidad.entidad,
      label: entidad.entidad,
    }))
  }

  async listarTodosDestinatarios(paginacionQueryDto: FiltrosDestinatarioDto) {
    return await this.destinatarioRepositorio.listarTodos(paginacionQueryDto)
  }

  async actualizarDestinatario(
    id: string,
    datos: CrearActualizarDestinatariosDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    // VALIDACIONES
    const destinatarioExistente =
      await this.destinatarioRepositorio.buscarPorId(id)
    if (!destinatarioExistente) {
      throw new NotFoundException(Messages.EXCEPTION_DEFAULT)
    }

    //VALIDACIONES FORM DESTINATARIO
    await this.validarDatosDestinatario(datos)

    if (datos.nombre !== destinatarioExistente.nombre) {
      // Verifica si existe otro destinatario con el nuevo nombre
      const destinatarioRepetido =
        await this.destinatarioRepositorio.buscarNombre(datos.nombre)

      if (destinatarioRepetido && destinatarioRepetido.id !== id) {
        throw new ConflictException(
          'Ya existe un destinatario con el mismo nombre.'
        )
      }
    }

    const datosValidados = await this.armarDatosDestinatario(datos)

    const op = async (transaction: EntityManager) => {
      // OPERACIONES
      await this.destinatarioRepositorio.actualizar(
        id,
        datosValidados,
        usuarioAuditoria,
        transaction
      )
      return { id }
    }

    return transaction
      ? await op(transaction)
      : await this.destinatarioRepositorio.runTransaction(op)
  }

  async activar(
    idDestinatario: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    // VALIDACIONES
    const destinatario =
      await this.destinatarioRepositorio.buscarPorId(idDestinatario)
    if (!destinatario) {
      throw new NotFoundException(Messages.DESTINATARIO_NOT_FOUND)
    }

    const op = async (transaction: EntityManager) => {
      // OPERACIONES
      await this.destinatarioRepositorio.activarEstado(
        idDestinatario,
        { estado: DestinatarioEstado.ACTIVO },
        usuarioAuditoria,
        transaction
      )
      return {
        id: idDestinatario,
        estado: { estado: DestinatarioEstado },
      }
    }

    return transaction
      ? await op(transaction)
      : await this.destinatarioRepositorio.runTransaction(op)
  }

  async inactivar(
    idDestinatario: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    // VALIDACIONES
    const destinatario =
      await this.destinatarioRepositorio.buscarPorId(idDestinatario)

    if (!destinatario) {
      throw new NotFoundException(Messages.DESTINATARIO_NOT_FOUND)
    }

    const op = async (transaction: EntityManager) => {
      // OPERACIONES
      await this.destinatarioRepositorio.inactivarEstado(
        idDestinatario,
        { estado: DestinatarioEstado.INACTIVO },
        usuarioAuditoria,
        transaction
      )
      return {
        id: idDestinatario,
        estado: { estado: DestinatarioEstado },
      }
    }

    return transaction
      ? await op(transaction)
      : await this.destinatarioRepositorio.runTransaction(op)
  }

  async buscarPorId(id: string, transaction?: EntityManager) {
    const destinatario = await this.destinatarioRepositorio.buscarPorId(
      id,
      transaction
    )
    if (!destinatario) {
      throw new PreconditionFailedException(Messages.DESTINATARIO_NOT_FOUND)
    }
    return destinatario
  }

  async eliminar(idDestinatario: string, transaction?: EntityManager) {
    const destinatario =
      await this.destinatarioRepositorio.buscarPorId(idDestinatario)
    if (!destinatario) {
      throw new NotFoundException(Messages.EXCEPTION_DEFAULT)
    }

    const op = async (transaction: EntityManager) => {
      return await this.destinatarioRepositorio.eliminarDestinatario(
        idDestinatario,
        transaction
      )
    }
    return transaction
      ? await op(transaction)
      : await this.destinatarioRepositorio.runTransaction(op)
  }

  async sincronizarDestinatarios(
    usuarioAuditoria: string,
    transaccion?: EntityManager
  ) {
    const destinatariosSincronizar =
      await this.nidoLondrasService.listarEntidades()

    if (!destinatariosSincronizar?.length) {
      throw new NotFoundException(Messages.DESTINATARIOS_NOT_FOUND)
    }

    const op = async (transaction: EntityManager) => {
      const destinatariosExistentes =
        await this.destinatarioRepositorio.listarPorEntidadesPublicas(
          transaction
        )

      const operaciones = destinatariosExistentes.flatMap((destinatario) => {
        const destinatarioObtenido = destinatariosSincronizar.find(
          (d) => d.id === destinatario.idEntidadGobBo
        )

        if (destinatarioObtenido && !destinatario.habilitadoEnNido) {
          return [
            this.destinatarioRepositorio.actualizarEnNido(
              destinatario.id,
              usuarioAuditoria,
              true,
              transaction
            ),
          ]
        }

        if (!destinatarioObtenido && destinatario.habilitadoEnNido) {
          return [
            this.destinatarioRepositorio.actualizarEnNido(
              destinatario.id,
              usuarioAuditoria,
              false,
              transaction
            ),
          ]
        }

        return []
      })

      await Promise.all(operaciones)
    }

    await (transaccion
      ? op(transaccion)
      : this.destinatarioRepositorio.runTransaction(op))
  }

  @Cron(process.env.NIDO_LONDRAS_CRON_SINCRONIZAR_ENTIDADES || DATE_DISABLED)
  async verificarAsignacionCargos() {
    const jobId = `jobId_${cronQueuesEnum.ENTIDADES_NIDO}`
    const taskId = uuid()
    const workerInstance: WorkerInstance = {
      method: this.verificarActualizaciones.name,
      payload: { jobId, taskId },
    }
    try {
      await this.workerQueue.add(
        cronQueuesEnum.ENTIDADES_NIDO,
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

  async verificarActualizaciones(payload: { jobId: string; taskId: string }) {
    await this.activarSincronizacionCron(payload)
  }

  async activarSincronizacionCron(payload: { jobId: string; taskId: string }) {
    this.logger.auditInfo(
      'cronjob',
      `CRON SINCRONIZAR: Actualizar datos de nido de Londras`,
      { payload }
    )
    try {
      await this.sincronizarDestinatarios(USUARIO_SISTEMA)
    } catch (error) {
      this.logger.error(
        new BaseException(error, {
          mensaje: 'Falló al sincronizar destinatarios',
          metadata: { payload, error },
        })
      )
      this.logger.auditError('cronjob', `Falló al sincronizar destinatarios`, {
        payload,
        error,
      })
    }
  }

  /**
   * Obtenemos el nombre de la entidad destinatario basado en el ID de la entidad
   * @param datos
   * @returns {string | undefined}
   */
  private async nombreEntidadDestinatario(
    datos: CrearActualizarDestinatariosDto
  ): Promise<string | undefined> {
    let nombreEntidad = datos.nombreEntidad
    if (
      datos.idEntidadGobBo &&
      datos.tipo === ParamTipoDestinatario.ENTIDAD_PUBLICA
    ) {
      const entidad = await this.entidadServicio.buscarEntidadPorIdGobBo(
        datos.idEntidadGobBo
      )
      if (!entidad) {
        throw new NotFoundException(
          'No se encontró la entidad pública con el ID proporcionado.'
        )
      }
      nombreEntidad = entidad.nombre
    }
    return nombreEntidad
  }

  /**
   * Arma los datos del destinatario según el tipo de destinatario
   * @param datos
   * @returns {CrearActualizarDestinatariosDto}
   */
  private async armarDatosDestinatario(
    datos: CrearActualizarDestinatariosDto
  ): Promise<CrearActualizarDestinatariosDto> {
    const { idEntidadGobBo, nombreEntidad, nombre, tipo, cargo, direccion } =
      datos

    switch (tipo) {
      case ParamTipoDestinatario.ENTIDAD_PUBLICA: {
        const entidadNombre = await this.nombreEntidadDestinatario(datos)
        return {
          idEntidadGobBo,
          nombreEntidad: entidadNombre,
          nombre,
          tipo,
          cargo,
          direccion,
        }
      }
      case ParamTipoDestinatario.ENTIDAD_PRIVADA:
        return {
          nombreEntidad,
          nombre,
          tipo,
          cargo,
          direccion,
        }
      case ParamTipoDestinatario.PERSONA_NATURAL:
        return {
          nombreEntidad: undefined,
          nombre,
          tipo,
          cargo: undefined,
          direccion: direccion,
        }
      default:
        throw new BadRequestException('Tipo de destinatario no válido')
    }
  }
}
