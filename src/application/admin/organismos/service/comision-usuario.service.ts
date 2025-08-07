import {
  Inject,
  Injectable,
  NotFoundException,
  PreconditionFailedException,
} from '@nestjs/common'
import { BaseService } from '../../../../common/base'
import {
  ComisionUsuarioRepository,
  TrayectoriaComisionUsuarioRepository,
} from '../repository'
import { EntityManager } from 'typeorm'
import { PaginacionQueryDto } from '../../../../common/dto/paginacion-query.dto'
import { ComisionUsuarioEstado } from '../constant'
import { AsignacionService } from '../../asignaciones/service'
import dayjs from 'dayjs'

@Injectable()
export class ComisionUsuarioService extends BaseService {
  constructor(
    @Inject(ComisionUsuarioRepository)
    private comisionUsuarioRepositorio: ComisionUsuarioRepository,
    @Inject(TrayectoriaComisionUsuarioRepository)
    private trayectoriaComisionUsuarioRepositorio: TrayectoriaComisionUsuarioRepository,
    private asignacionServicio: AsignacionService
  ) {
    super()
  }

  async asignarUsuarioComision(
    datos: {
      idUsuario: string
      idOrganismo: string
      fechaInicio: string
      fechaFin: string | null
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const op = async (transaction: EntityManager) => {
      const estadoPendiente =
        datos.fechaInicio && dayjs(datos.fechaInicio).isAfter(dayjs())

      const nuevoEstado = estadoPendiente
        ? ComisionUsuarioEstado.PENDIENTE
        : ComisionUsuarioEstado.ACTIVO

      const existeAsignacion =
        await this.comisionUsuarioRepositorio.buscarAsignacion(
          datos.idUsuario,
          datos.idOrganismo,
          transaction
        )

      await this.verificaAsignacionComision(datos, transaction)

      if (existeAsignacion) {
        // cambiar el estado según la fecha de inicio (ACTIVO o PENDIENTE)
        await this.comisionUsuarioRepositorio.actualizarAsignacion(
          existeAsignacion.id,
          {
            fechaInicio: datos.fechaInicio,
            fechaFin: datos.fechaFin,
            fechaFinalizacion: null,
            estado: nuevoEstado,
          },
          usuarioAuditoria,
          transaction
        )

        return { id: existeAsignacion.id }
      }

      return await this.comisionUsuarioRepositorio.crear(
        {
          idUsuario: datos.idUsuario,
          idOrganismo: datos.idOrganismo,
          fechaInicio: datos.fechaInicio,
          fechaFin: datos.fechaFin,
          estado: nuevoEstado,
        },
        usuarioAuditoria,
        transaction
      )
    }

    return transaction
      ? await op(transaction)
      : await this.comisionUsuarioRepositorio.runTransaction(op)
  }

  async finalizarAsignacion(
    datos: {
      idUsuario: string
      idOrganismo: string
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const op = async (transaction: EntityManager) => {
      const existeAsignacion =
        await this.comisionUsuarioRepositorio.buscarAsignacion(
          datos.idUsuario,
          datos.idOrganismo,
          transaction
        )

      if (!existeAsignacion) {
        throw new NotFoundException(
          'No se encontró la asignación Usuario Comisión'
        )
      }

      if (existeAsignacion.estado !== ComisionUsuarioEstado.ACTIVO) {
        throw new NotFoundException(
          'La asignación Usuario Comisión no se encuentra ACTIVA'
        )
      }

      const fechaFinUpdate = dayjs(dayjs().toDate()).endOf('day').toDate()

      const historicoAsignacionesComision =
        await this.trayectoriaComisionUsuarioRepositorio.crearHistorico(
          existeAsignacion,
          usuarioAuditoria,
          fechaFinUpdate,
          transaction
        )
      if (!historicoAsignacionesComision) {
        throw new NotFoundException(
          'No se ha creado el historial de comisiones del usuario.'
        )
      }

      await this.comisionUsuarioRepositorio.finalizarAsignacion(
        existeAsignacion.id,
        usuarioAuditoria,
        fechaFinUpdate,
        transaction
      )
    }

    return transaction
      ? await op(transaction)
      : await this.comisionUsuarioRepositorio.runTransaction(op)
  }

  async removerAsignacionUsuarioComision(
    datos: {
      idUsuario: string
      idOrganismo: string
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const op = async (transaction: EntityManager) => {
      const existeAsignacion =
        await this.comisionUsuarioRepositorio.buscarAsignacion(
          datos.idUsuario,
          datos.idOrganismo,
          transaction
        )

      if (!existeAsignacion) {
        throw new NotFoundException(
          'No se encontró la asignación Usuario Comisión'
        )
      }

      await this.comisionUsuarioRepositorio.eliminarAsignacion(
        existeAsignacion.id,
        usuarioAuditoria,
        transaction
      )
    }

    return transaction
      ? await op(transaction)
      : await this.comisionUsuarioRepositorio.runTransaction(op)
  }

  async listarHistoricoComisionUsuario(
    idUsuario: string,
    paginacionQueryDto: PaginacionQueryDto
  ) {
    return await this.trayectoriaComisionUsuarioRepositorio.listarHistoricoComisionUsuario(
      idUsuario,
      paginacionQueryDto
    )
  }

  async obtenerComisionActiva(idUsuario: string, transaction?: EntityManager) {
    const comision = await this.comisionUsuarioRepositorio.existeAsignacion(
      idUsuario,
      ComisionUsuarioEstado.ACTIVO,
      transaction
    )
    if (!comision) return null

    // VERIFICA LAS FECHAS DE ASIGNACIÓN DEL CARGO independiente del estado en el que se encuentre
    const fechaInicioValida = !dayjs(comision.fechaInicio).isAfter(dayjs())
    const fechaFinValida =
      !comision.fechaFin || dayjs().isBefore(dayjs(comision.fechaFin))

    if (!fechaInicioValida) {
      return null
    }

    if (!fechaFinValida) {
      return null
    }

    if (comision.fechaFinalizacion) {
      return null
    }
    // FIN - VERIFICACIÓN DE FECHAS

    return comision
  }

  async buscarComisionesParaFinalizar() {
    return await this.comisionUsuarioRepositorio.buscarComisionesParaFinalizar()
  }

  async buscarComisionesPendientesActivacion() {
    return await this.comisionUsuarioRepositorio.buscarComisionesPendientesActivacion()
  }

  async activarAsignacion(
    datos: {
      idUsuario: string
      idOrganismo: string
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const uComision = await this.comisionUsuarioRepositorio.buscarAsignacion(
      datos.idUsuario,
      datos.idOrganismo,
      transaction
    )

    if (!uComision) {
      throw new NotFoundException(
        'No se encontró la asignación Usuario Comisión'
      )
    }

    // ACTIVAMOS LA ASIGNACIÓN
    await this.comisionUsuarioRepositorio.activarAsignacion(
      uComision.id,
      usuarioAuditoria,
      transaction
    )
  }

  private async verificaAsignacionComision(
    datos: {
      idUsuario: string
      idOrganismo: string
      fechaInicio: string
      fechaFin: string | null
    },
    transaction: EntityManager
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

    // VERIFICA QUE EL CARGO SELECCIONADO SE ENCUENTRE DISPONIBLE EN EL SELECTOR DE CARGOS
    await this.asignacionServicio.verificaAsignacionComision(
      datos.idUsuario,
      datos.idOrganismo,
      transaction
    )

    // VERIFICA QUE CADA USUARIO SOLO TENGA UNA ÚNICA COMISIÓN
    const yaTieneComision =
      await this.comisionUsuarioRepositorio.buscarPorUsuario(
        datos.idUsuario,
        [ComisionUsuarioEstado.ACTIVO, ComisionUsuarioEstado.PENDIENTE],
        transaction
      )

    if (yaTieneComision && yaTieneComision.idOrganismo !== datos.idOrganismo) {
      throw new NotFoundException('El usuario ya tiene designada una comisión')
    }
  }
}
