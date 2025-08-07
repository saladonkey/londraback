import {
  Inject,
  NotFoundException,
  PreconditionFailedException,
} from '@nestjs/common'
import { BaseService } from '../../../../common/base'
import { UsuarioCargoRepository } from '../repository'
import { EntityManager } from 'typeorm'
import {
  ParamTipoAsignacionCargo,
  ParamTipoParticipanteHR,
} from '../../../../common/constants/parametro.enum'
import { UsuarioCargoEstado } from '../constant'
import { TrayectoriaUsuarioCargoService } from './trayectoria-usuario-cargo.service'
import { UsuarioCargo } from '../entity'
import { AsignacionService } from '../../asignaciones/service'
import dayjs from 'dayjs'
import { Messages } from '../../../../common/constants/response-messages'
import { UtilService } from '../../../../common/lib/util.service'
import { RealizarAccionComo } from '../../../correspondencia/hojas-ruta/constant'

export class UsuarioCargoService extends BaseService {
  constructor(
    @Inject(UsuarioCargoRepository)
    private usuarioCargoRepositorio: UsuarioCargoRepository,
    private asignacionServicio: AsignacionService,
    private trayectoriaUsuarioCargoServicio: TrayectoriaUsuarioCargoService
  ) {
    super()
  }

  private async verificaAsignacionCargo(
    datos: {
      idUsuario: string
      idCargo: string
      tipoAsignacion: ParamTipoAsignacionCargo
      fechaInicio: string
      fechaFin: string | null
      idDocInterino?: string | null
    },
    existeAsignacion: UsuarioCargo | null,
    nuevoEstado: UsuarioCargoEstado,
    transaction?: EntityManager
  ) {
    const fechaInicio = dayjs(datos.fechaInicio)
    const fechaActual = dayjs(dayjs().format('YYYY-MM-DD'))

    // VERIFICAMOS QUE LA FECHA DE INICIO NO SEA ANTERIOR A LA FECHA ACTUAL
    if (fechaInicio.isBefore(fechaActual)) {
      throw new PreconditionFailedException(
        `La fecha de inicio no puede ser anterior a la fecha actual`
      )
    }

    if (datos.fechaFin && datos.fechaInicio) {
      const fechaFin = dayjs(datos.fechaFin)
      if (fechaInicio.isAfter(fechaFin)) {
        throw new PreconditionFailedException(
          `La fecha de inicio debe ser igual o anterior a la fecha de fin.`
        )
      }
    }

    // SI EXISTE LA ASIGNACIÓN NOS ASEGURAMOS DE QUE SE PUEDAN REALIZAR CAMBIOS SOLAMENTE SI SE ENCUENTRA EN ESTADO PENDIENTE
    if (
      existeAsignacion &&
      (existeAsignacion.estado === UsuarioCargoEstado.ACTIVO ||
        existeAsignacion.estado === UsuarioCargoEstado.AUSENTE)
    ) {
      throw new PreconditionFailedException(
        'No se permite modificar una asignación de cargo activa'
      )
    }

    // NOS ASEGURAMOS QUE NO TENGA PENDIENTES SOLAMENTE SI LA ASIGNACIÓN SE ENCUENTRA OPERATIVA Y ADEMÁS SE MODIFICARON LAS FECHAS
    if (existeAsignacion) {
      const fechaComparacionActual = {
        fechaInicio: dayjs(existeAsignacion.fechaInicio).format('YYYY-MM-DD'),
        fechaFin: existeAsignacion.fechaFin
          ? dayjs(existeAsignacion.fechaFin).format('YYYY-MM-DD')
          : null,
      }
      const fechaComparacionNueva = {
        fechaInicio: datos.fechaInicio,
        fechaFin: datos.fechaFin,
      }
      const fechaInicioFinModificada =
        JSON.stringify(fechaComparacionActual) !==
        JSON.stringify(fechaComparacionNueva)

      const asignacionOperativa =
        existeAsignacion.estado === UsuarioCargoEstado.ACTIVO ||
        existeAsignacion.estado === UsuarioCargoEstado.AUSENTE

      if (asignacionOperativa && fechaInicioFinModificada) {
        const { tienePendientes, tareaPendiente } =
          await this.asignacionServicio.tieneTareasPendientes(
            datos.idUsuario,
            datos.idCargo,
            transaction
          )
        if (tienePendientes && tareaPendiente) {
          throw new PreconditionFailedException(
            `No podemos modificar las fechas de asignación de este cargo. ${tareaPendiente}`
          )
        }
      }
    }

    // VERIFICA QUE EL CARGO SELECCIONADO SE ENCUENTRE DISPONIBLE EN EL SELECTOR DE CARGOS
    await this.asignacionServicio.verificaAsignacionFuncionario(
      datos.idUsuario,
      undefined,
      datos.tipoAsignacion,
      datos.idCargo,
      transaction
    )

    // VERIFICAMOS QUE NO TENGA 2 O MÁS TITULARES OPERATIVOS (TAMBIEN CON INTERINOS).
    const yaTieneCargo =
      await this.usuarioCargoRepositorio.buscarTipoAsignacion(
        datos.tipoAsignacion,
        datos.idUsuario,
        undefined,
        [
          UsuarioCargoEstado.ACTIVO,
          UsuarioCargoEstado.AUSENTE,
          UsuarioCargoEstado.PENDIENTE,
        ],
        transaction
      )

    if (yaTieneCargo && yaTieneCargo.idCargo !== datos.idCargo) {
      throw new PreconditionFailedException(
        `El usuario ya tiene designado un cargo de tipo ${datos.tipoAsignacion}`
      )
    }

    // VERIFICAMOS QUE EL CARGO NO SE ENCUENTRE ASIGNADO A OTRO USUARIO
    const existeAsignacionOtroUsuario =
      await this.usuarioCargoRepositorio.buscarTipoAsignacion(
        datos.tipoAsignacion,
        undefined,
        datos.idCargo,
        [
          UsuarioCargoEstado.ACTIVO,
          UsuarioCargoEstado.AUSENTE,
          UsuarioCargoEstado.PENDIENTE,
        ],
        transaction
      )

    if (
      existeAsignacionOtroUsuario &&
      existeAsignacionOtroUsuario.idUsuario !== datos.idUsuario
    ) {
      throw new PreconditionFailedException(
        `El cargo ${existeAsignacionOtroUsuario.cargo.nombre} de tipo ${datos.tipoAsignacion} ya está asignado a otro usuario.`
      )
    }

    // SI SE ESTÁ CREANDO UN TITULAR ACTIVO, VERIFICAMOS QUE EL MISMO CARGO NO TENGA UN INTERINO ACTIVO.
    if (
      nuevoEstado === UsuarioCargoEstado.ACTIVO &&
      datos.tipoAsignacion === ParamTipoAsignacionCargo.TITULAR
    ) {
      const asignacionDelInterino =
        await this.usuarioCargoRepositorio.buscarTipoAsignacion(
          ParamTipoAsignacionCargo.INTERINO,
          undefined,
          datos.idCargo,
          [UsuarioCargoEstado.ACTIVO],
          transaction
        )

      if (
        asignacionDelInterino &&
        asignacionDelInterino.idUsuario !== datos.idUsuario
      ) {
        throw new PreconditionFailedException(
          `El cargo ${asignacionDelInterino.cargo.nombre} tiene un usuario INTERINO activo, debe finalizar este para poder continuar con la asignación.`
        )
      }
    }

    // SI SE ESTÁ CREANDO UN INTERINO, VERIFICAMOS QUE SU CARGO TITULAR SE ENCUENTRE ACTIVO.
    if (
      nuevoEstado === UsuarioCargoEstado.ACTIVO &&
      datos.tipoAsignacion === ParamTipoAsignacionCargo.INTERINO
    ) {
      const titularActivo =
        await this.usuarioCargoRepositorio.buscarTipoAsignacion(
          ParamTipoAsignacionCargo.TITULAR,
          datos.idUsuario,
          undefined,
          [UsuarioCargoEstado.ACTIVO],
          transaction
        )

      if (!titularActivo) {
        throw new PreconditionFailedException(
          `El usuario NO puede ser interino porque no tiene asignado un cargo TITULAR que se encuentre en estado ACTIVO`
        )
      }
    }

    // SI SE ESTÁ CREANDO UN INTERINO, VERIFICAMOS QUE LAS FECHAS SE ENCUENTREN DENTRO DEL RANGO DE FECHAS DEL CARGO TITULAR
    if (datos.tipoAsignacion === ParamTipoAsignacionCargo.INTERINO) {
      const titularAsignado =
        await this.usuarioCargoRepositorio.buscarTipoAsignacion(
          ParamTipoAsignacionCargo.TITULAR,
          datos.idUsuario,
          undefined,
          [
            UsuarioCargoEstado.ACTIVO,
            UsuarioCargoEstado.AUSENTE,
            UsuarioCargoEstado.PENDIENTE,
          ],
          transaction
        )

      if (!titularAsignado) {
        throw new PreconditionFailedException(
          `El usuario NO puede ser interino porque no tiene asignado un cargo TITULAR`
        )
      }

      const fechaInicioTitular = dayjs(titularAsignado.fechaInicio)
      const fechaFinTitular = titularAsignado.fechaFin
        ? dayjs(titularAsignado.fechaFin)
        : null

      if (fechaInicio.isBefore(fechaInicioTitular)) {
        throw new PreconditionFailedException(
          'La fecha de inicio NO puede ser mayor a la fecha de inicio del cargo TITULAR'
        )
      }

      if (fechaFinTitular) {
        const fechaFin = datos.fechaFin ? dayjs(datos.fechaFin) : null
        if (!fechaFin || fechaFin.isAfter(fechaFinTitular)) {
          throw new PreconditionFailedException(
            `El usuario no puede asumir un interinato después del ${fechaFinTitular.format('DD/MM/YYYY')}`
          )
        }
      }
    }
  }

  async asignarUsuarioCargo(
    datos: {
      idUsuario: string
      idCargo: string
      tipoAsignacion: ParamTipoAsignacionCargo
      fechaInicio: string
      fechaFin: string | null
      idDocInterino?: string | null
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ): Promise<{ id: string }> {
    const estadoPendiente =
      datos.fechaInicio && dayjs(datos.fechaInicio).isAfter(dayjs())

    const nuevoEstado = estadoPendiente
      ? UsuarioCargoEstado.PENDIENTE
      : UsuarioCargoEstado.ACTIVO

    let idUsuarioCargo: string | null = null

    // VERIFICAMOS SI EL USUARIO YA TENIA EL CARGO ASIGNADO
    const existeAsignacion =
      await this.usuarioCargoRepositorio.buscarAsignacion(
        datos.idUsuario,
        datos.idCargo,
        transaction
      )

    await this.verificaAsignacionCargo(
      datos,
      existeAsignacion,
      nuevoEstado,
      transaction
    )

    const op = async (transaction: EntityManager) => {
      if (existeAsignacion) {
        await this.usuarioCargoRepositorio.actualizarAsignacion(
          existeAsignacion.id,
          {
            fechaInicio: datos.fechaInicio,
            fechaFin: datos.fechaFin,
            tipoAsignacion: datos.tipoAsignacion,
            idDocInterino: datos.idDocInterino || null,
            estado: nuevoEstado,
          },
          usuarioAuditoria,
          transaction
        )
        await this.usuarioCargoRepositorio.activarAsignacion(
          existeAsignacion.id,
          nuevoEstado,
          usuarioAuditoria,
          transaction
        )

        idUsuarioCargo = existeAsignacion.id
      }

      if (!existeAsignacion) {
        const nuevaAsignacion =
          await this.usuarioCargoRepositorio.crearAsignacion(
            {
              idUsuario: datos.idUsuario,
              idCargo: datos.idCargo,
              tipoAsignacion: datos.tipoAsignacion,
              fechaInicio: datos.fechaInicio,
              fechaFin: datos.fechaFin,
              idDocInterino: datos.idDocInterino,
              estado: nuevoEstado,
            },
            usuarioAuditoria,
            transaction
          )

        idUsuarioCargo = nuevaAsignacion.id
      }

      const esInterino =
        datos.tipoAsignacion === ParamTipoAsignacionCargo.INTERINO

      if (esInterino) {
        if (nuevoEstado === UsuarioCargoEstado.ACTIVO) {
          // DESACTIVAMOS AL TITULAR DE ESTE INTERINATO
          await this.desactivarTitularDelInterino(
            datos.idCargo,
            usuarioAuditoria,
            transaction
          )
        }
        if (nuevoEstado === UsuarioCargoEstado.PENDIENTE) {
          // ACTIVAMOS AL TITULAR DE ESTE INTERINATO
          await this.activarTitularDelInterino(
            datos.idCargo,
            usuarioAuditoria,
            transaction
          )
        }
      }

      if (!idUsuarioCargo) {
        throw new Error('Falló al obtener el id de la asignación')
      }

      return { id: idUsuarioCargo }
    }

    return transaction
      ? await op(transaction)
      : await this.usuarioCargoRepositorio.runTransaction(op)
  }

  async activarAsignacion(
    datos: {
      idUsuario: string
      idCargo: string
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const uCargo = await this.usuarioCargoRepositorio.buscarAsignacion(
      datos.idUsuario,
      datos.idCargo,
      transaction
    )
    if (!uCargo) {
      throw new NotFoundException('No se encontró la asignación Usuario Cargo')
    }

    // ACTIVAMOS LA ASIGNACION
    await this.usuarioCargoRepositorio.activarAsignacion(
      uCargo.id,
      UsuarioCargoEstado.ACTIVO,
      usuarioAuditoria,
      transaction
    )

    const esInterino =
      uCargo.tipoAsignacion === ParamTipoAsignacionCargo.INTERINO

    if (esInterino) {
      // DESACTIVAMOS AL TITULAR DE ESTE INTERINATO
      await this.desactivarTitularDelInterino(
        uCargo.idCargo,
        usuarioAuditoria,
        transaction
      )
    }
  }

  /**
   * Inactiva al TITULAR de un interino
   * @param idCargoInterino
   * @param usuarioAuditoria
   * @param transaction
   */
  private async desactivarTitularDelInterino(
    idCargoInterino: string,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const existeTitular =
      await this.usuarioCargoRepositorio.buscarAsignacionPorCargo(
        idCargoInterino,
        ParamTipoAsignacionCargo.TITULAR,
        UsuarioCargoEstado.ACTIVO,
        transaction
      )

    if (existeTitular) {
      await this.usuarioCargoRepositorio.actualizarEstadoAsignacion(
        existeTitular.id,
        UsuarioCargoEstado.AUSENTE,
        usuarioAuditoria,
        transaction
      )
    }
  }

  async removerAsignacionUsuarioCargo(
    datos: {
      idUsuario: string
      idCargo: string
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const existeAsignacion =
      await this.usuarioCargoRepositorio.buscarAsignacion(
        datos.idUsuario,
        datos.idCargo,
        transaction
      )

    if (!existeAsignacion) {
      throw new NotFoundException('No se encontró la asignación Usuario Cargo')
    }

    // VERIFICAMOS QUE NO TENGA PENDIENTES
    const { tienePendientes, tareaPendiente } =
      await this.asignacionServicio.tieneTareasPendientes(
        datos.idUsuario,
        datos.idCargo,
        transaction
      )
    if (tienePendientes && tareaPendiente) {
      throw new PreconditionFailedException(
        `No podemos eliminar la asignación de este cargo. ${tareaPendiente}`
      )
    }

    const op = async (transaction: EntityManager) => {
      // 1ro REMOVEMOS LA ASIGNACIÓN
      await this.usuarioCargoRepositorio.eliminarAsignacion(
        existeAsignacion.id,
        usuarioAuditoria,
        transaction
      )

      // 2do Si se trata de un INTERINO activamos a su TITULAR
      const esInterino =
        existeAsignacion.tipoAsignacion === ParamTipoAsignacionCargo.INTERINO

      if (esInterino) {
        await this.activarTitularDelInterino(
          existeAsignacion.idCargo,
          usuarioAuditoria,
          transaction
        )
      }
    }

    return transaction
      ? await op(transaction)
      : await this.usuarioCargoRepositorio.runTransaction(op)
  }

  async finalizarAsignacion(
    datos: {
      idUsuario: string
      idCargo: string
    },
    tipoEjecucion: 'CRON' | 'MANUAL',
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const existeAsignacion =
      await this.usuarioCargoRepositorio.buscarAsignacion(
        datos.idUsuario,
        datos.idCargo,
        transaction
      )

    if (!existeAsignacion) {
      throw new NotFoundException('No se encontró la asignación Usuario Cargo')
    }

    if (
      !(
        existeAsignacion.estado === UsuarioCargoEstado.ACTIVO ||
        existeAsignacion.estado === UsuarioCargoEstado.PENDIENTE ||
        existeAsignacion.estado === UsuarioCargoEstado.AUSENTE
      )
    ) {
      throw new NotFoundException(
        'La asignación Usuario Cargo no se encuentra ACTIVA'
      )
    }

    const op = async (transaction: EntityManager) => {
      // 1ro FINALIZAMOS LA ASIGNACIÓN
      const fechaFin = dayjs(existeAsignacion.fechaFin)
      const fechaActual = dayjs()

      const cambiarFechaFin =
        tipoEjecucion === 'MANUAL' &&
        fechaActual.format('YYYY-MM-DD') !== fechaFin.format('YYYY-MM-DD')

      if (cambiarFechaFin) {
        const nuevaFechaFin = fechaActual.format('YYYY-MM-DD HH:mm:ss')
        await this.usuarioCargoRepositorio.actualizarAsignacion(
          existeAsignacion.id,
          {
            fechaFin: nuevaFechaFin,
          },
          usuarioAuditoria,
          transaction
        )
      }

      const asignacionActualizada = cambiarFechaFin
        ? await this.usuarioCargoRepositorio.buscarAsignacion(
            datos.idUsuario,
            datos.idCargo,
            transaction
          )
        : existeAsignacion

      if (!asignacionActualizada) {
        throw new Error('Falló al obtener la asignación')
      }

      await this.finalizarCargoYCrearHistorico(
        asignacionActualizada,
        usuarioAuditoria,
        transaction
      )

      // 2do Si se trata de un INTERINO activamos a su TITULAR
      const esInterino =
        asignacionActualizada.tipoAsignacion ===
        ParamTipoAsignacionCargo.INTERINO

      if (esInterino) {
        // ACTIVAMOS AL TITULAR DE ESTE INTERINATO
        await this.activarTitularDelInterino(
          asignacionActualizada.idCargo,
          usuarioAuditoria,
          transaction
        )
      }
    }

    return transaction
      ? await op(transaction)
      : await this.usuarioCargoRepositorio.runTransaction(op)
  }

  async obtenerUsuarioPorCargo(
    idCargo: string,
    tipoAsignacion: ParamTipoAsignacionCargo,
    estados: UsuarioCargoEstado[],
    transaction?: EntityManager
  ) {
    return await this.usuarioCargoRepositorio.obtenerUsuarioPorCargo(
      idCargo,
      tipoAsignacion,
      estados,
      transaction
    )
  }

  private async activarTitularDelInterino(
    idCargoInterino: string,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    // BUSCAMOS LA ASIGNACION AUSENTE PARA ACTIVARLA
    const existeTitularAusente =
      await this.usuarioCargoRepositorio.buscarAsignacionPorCargo(
        idCargoInterino,
        ParamTipoAsignacionCargo.TITULAR,
        UsuarioCargoEstado.AUSENTE,
        transaction
      )

    if (existeTitularAusente) {
      let titularValido = false
      try {
        await this.verificarCargoActivoAusente(
          existeTitularAusente.idUsuario,
          existeTitularAusente.idCargo,
          'activar al titular del interino',
          transaction
        )
        titularValido = true
      } catch (err) {
        this.logger.warn(`No se pudo activar al TITULAR de este interino`, {
          idCargoInterino,
          existeTitularAusente,
          err,
        })
      }

      if (titularValido) {
        await this.usuarioCargoRepositorio.activarAsignacion(
          existeTitularAusente.id,
          UsuarioCargoEstado.ACTIVO,
          usuarioAuditoria,
          transaction
        )
      }
    }
  }

  private async finalizarCargoYCrearHistorico(
    datosUsuarioCargo: UsuarioCargo,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    if (!datosUsuarioCargo.fechaFin) {
      throw new PreconditionFailedException(
        'Debe especificar la fecha fin del cargo'
      )
    }
    const historicoAsignacionesCargos =
      await this.trayectoriaUsuarioCargoServicio.crearHistorico(
        {
          idCargo: datosUsuarioCargo.idCargo,
          idUsuario: datosUsuarioCargo.idUsuario,
          fechaInicio: datosUsuarioCargo.fechaInicio,
          fechaFin: datosUsuarioCargo.fechaFin,
          tipoAsignacion: datosUsuarioCargo.tipoAsignacion,
        },
        usuarioAuditoria,
        transaction
      )
    if (!historicoAsignacionesCargos) {
      throw new NotFoundException(
        'No se creo el historial del Cargo del Usuario'
      )
    }
    await this.usuarioCargoRepositorio.finalizarAsignacion(
      datosUsuarioCargo.id,
      usuarioAuditoria,
      transaction
    )
  }

  /**
   * Verifica que el cargo de un determinado usuario se encuentre en estado ACTIVO
   * @param idUsuario
   * @param idCargo
   * @param mensaje
   * @param transaction
   * @returns
   */
  async verificarCargoActivo(
    idUsuario: string,
    idCargo: string,
    mensaje: string,
    transaction?: EntityManager
  ) {
    return await this._verificarCargoActivoUsuario(
      idUsuario,
      idCargo,
      mensaje,
      false,
      transaction
    )
  }

  /**
   * Verifica que el cargo de un determinado usuario se encuentre en estado ACTIVO o AUSENTE
   * @param idUsuario
   * @param idCargo
   * @param mensaje
   * @param transaction
   * @returns
   */
  async verificarCargoActivoAusente(
    idUsuario: string,
    idCargo: string,
    mensaje: string,
    transaction?: EntityManager
  ) {
    return await this._verificarCargoActivoUsuario(
      idUsuario,
      idCargo,
      mensaje,
      true,
      transaction
    )
  }

  private async _verificarCargoActivoUsuario(
    idUsuario: string,
    idCargo: string,
    mensaje: string,
    ignorarEstadoAusente: boolean,
    transaction?: EntityManager
  ) {
    const cargoUsuario = await this.usuarioCargoRepositorio.buscarAsignacion(
      idUsuario,
      idCargo,
      transaction
    )

    if (!cargoUsuario) {
      throw new PreconditionFailedException(Messages.CARGO_NOT_FOUND)
    }

    const nombreCargo = UtilService.armarNombreCargoAsignado({
      tituloCargo: cargoUsuario.cargo.nombre,
      esInterino:
        cargoUsuario.tipoAsignacion === ParamTipoAsignacionCargo.INTERINO,
    })
    const nombreUsuario = cargoUsuario.usuario.persona
      ? UtilService.armarNombreCompleto(cargoUsuario.usuario.persona)
      : ''

    switch (cargoUsuario.estado) {
      case UsuarioCargoEstado.PENDIENTE:
        throw new PreconditionFailedException(
          `El cargo "${nombreCargo}" de ${nombreUsuario} está pendiente de activación. No puede ${mensaje}.`
        )
      case UsuarioCargoEstado.AUSENTE: {
        if (!ignorarEstadoAusente) {
          const existeUsuarioInterinoActivo =
            await this.usuarioCargoRepositorio.buscarTipoAsignacion(
              ParamTipoAsignacionCargo.INTERINO,
              undefined,
              idCargo,
              [UsuarioCargoEstado.ACTIVO],
              transaction
            )
          if (existeUsuarioInterinoActivo) {
            throw new PreconditionFailedException(
              `El cargo "${nombreCargo}" de ${nombreUsuario} tiene asignado un usuario interino activo. No puede ${mensaje}.`
            )
          }
          throw new PreconditionFailedException(
            `El cargo "${nombreCargo}" de ${nombreUsuario} se encuentra marcado como ausente. No puede ${mensaje}.`
          )
        }
        break
      }
      case UsuarioCargoEstado.FINALIZADO:
        throw new PreconditionFailedException(
          `El cargo "${nombreCargo}" de ${nombreUsuario} se encuentra finalizado. No puede ${mensaje}.`
        )
      default:
        break
    }

    // VERIFICA LAS FECHAS DE ASIGNACIÓN DEL CARGO independiente del estado en el que se encuentre
    const fechaInicioValida = !dayjs(cargoUsuario.fechaInicio).isAfter(dayjs())
    const fechaFinValida =
      !cargoUsuario.fechaFin || dayjs().isBefore(dayjs(cargoUsuario.fechaFin))

    if (!fechaInicioValida) {
      throw new PreconditionFailedException(
        `El cargo "${nombreCargo}" de ${nombreUsuario} NO se encuentra ACTIVO, verifique la fecha de inicio. No puede ${mensaje}`
      )
    }

    if (!fechaFinValida) {
      throw new PreconditionFailedException(
        `El cargo "${nombreCargo}" de ${nombreUsuario} NO se encuentra ACTIVO verifique la fecha de finalización. No puede ${mensaje}`
      )
    }

    if (cargoUsuario.fechaFinalizacion) {
      throw new PreconditionFailedException(
        `El cargo "${nombreCargo}" de ${nombreUsuario} se encuentra finalizado. No puede ${mensaje}`
      )
    }
    // FIN - VERIFICACIÓN DE FECHAS

    return cargoUsuario
  }

  async buscarAsignacion(
    idUsuario: string,
    idCargo: string,
    transaction?: EntityManager
  ) {
    return await this.usuarioCargoRepositorio.buscarAsignacion(
      idUsuario,
      idCargo,
      transaction
    )
  }

  async listarTodasAsignacionesUsuario(
    idUsuario: string,
    transaction?: EntityManager
  ) {
    return await this.usuarioCargoRepositorio.buscarTodasAsignacionesUsuario(
      idUsuario,
      transaction
    )
  }

  async obtenerTodosCargosUsuario(
    usuarioAuditoria: string,
    tipo: ParamTipoParticipanteHR,
    realizarAccionComo?: RealizarAccionComo
  ) {
    // Se movio desde BandejaHojaRutaService.obtenerCargosUsuario
    let idsCargos: string[] = []
    if (tipo === ParamTipoParticipanteHR.CARGO) {
      const cargosUsuario =
        await this.listarTodasAsignacionesUsuario(usuarioAuditoria)

      if (realizarAccionComo === RealizarAccionComo.INTERINO) {
        idsCargos = cargosUsuario
          .filter(
            (cargo) =>
              cargo.tipoAsignacion === ParamTipoAsignacionCargo.INTERINO
          )
          .map((cargo) => cargo.idCargo)
      } else if (realizarAccionComo === RealizarAccionComo.TITULAR) {
        idsCargos = cargosUsuario
          .filter(
            (cargo) => cargo.tipoAsignacion === ParamTipoAsignacionCargo.TITULAR
          )
          .map((cargo) => cargo.idCargo)
      } else {
        idsCargos = cargosUsuario.map((cargo) => cargo.idCargo)
      }
    }

    return idsCargos
  }
}
