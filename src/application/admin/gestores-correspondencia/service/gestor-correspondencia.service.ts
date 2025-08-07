import { Inject, Injectable, PreconditionFailedException } from '@nestjs/common'
import { BaseService } from '../../../../common/base'
import { FiltrosGestorDto } from '../../regionales/dto/filtro-regional.dto'
import { EntityManager } from 'typeorm'
import { ActualizarGestorCorrespondenciaDto } from '../dto/actualizar-gestor-correspondencia.dto'
import { GestorCorrespondenciaEstado } from '../constant'
import { GestorCorrespondenciaRepository } from '../repository'
import {
  ParamBandeja,
  ParamTipoParticipanteHR,
} from '../../../../common/constants/parametro.enum'
import { ParticipanteAuditoria } from '../../../../common/dto/abstract-controller.dto'
import { ParticipanteHojaRutaRepository } from '../../../correspondencia/hojas-ruta/repository'

@Injectable()
export class GestorCorrespondenciaService extends BaseService {
  constructor(
    @Inject(GestorCorrespondenciaRepository)
    private gestorCorrespondenciaRepositorio: GestorCorrespondenciaRepository,
    @Inject(ParticipanteHojaRutaRepository)
    private participanteHojaRutaRepositorio: ParticipanteHojaRutaRepository
  ) {
    super()
  }

  async listar(paginacionQueryDto: FiltrosGestorDto) {
    return await this.gestorCorrespondenciaRepositorio.listar(
      paginacionQueryDto
    )
  }

  async listarTodosGestores(transaction?: EntityManager) {
    return await this.gestorCorrespondenciaRepositorio.listarTodosGestores(
      transaction
    )
  }

  async crear(
    datos: {
      nombre: string
      idRegional: string
      gestorSalida?: boolean
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    return await this.gestorCorrespondenciaRepositorio.crear(
      datos,
      usuarioAuditoria,
      transaction
    )
  }

  async actualizarDatos(
    idRegional: string,
    datos: ActualizarGestorCorrespondenciaDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    // OPERACIONES
    const op = async (transaction: EntityManager) => {
      return await this.gestorCorrespondenciaRepositorio.actualizar(
        idRegional,
        datos,
        usuarioAuditoria,
        transaction
      )
    }

    return transaction
      ? await op(transaction)
      : await this.gestorCorrespondenciaRepositorio.runTransaction(op)
  }

  async actualizarDatosGestorPorId(
    idGestor: string,
    datos: ActualizarGestorCorrespondenciaDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    // OPERACIONES
    const op = async (transaction: EntityManager) => {
      return await this.gestorCorrespondenciaRepositorio.actualizarGestorPorId(
        idGestor,
        datos,
        usuarioAuditoria,
        transaction
      )
    }

    return transaction
      ? await op(transaction)
      : await this.gestorCorrespondenciaRepositorio.runTransaction(op)
  }

  async activar(
    idGestor: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    // VALIDACIONES
    const existeGestor =
      await this.gestorCorrespondenciaRepositorio.buscarPorId(idGestor)

    if (!existeGestor) {
      throw new PreconditionFailedException(
        'El gestor de correspondencia no existe o no contiene un estado valido.'
      )
    }

    // OPERACIONES
    const op = async (transaction: EntityManager) => {
      return await this.gestorCorrespondenciaRepositorio.actualizarEstado(
        idGestor,
        GestorCorrespondenciaEstado.ACTIVO,
        usuarioAuditoria,
        transaction
      )
    }

    return transaction
      ? await op(transaction)
      : await this.gestorCorrespondenciaRepositorio.runTransaction(op)
  }

  async inactivar(
    idGestor: string,
    usuarioAuditoria: string,
    transaction?: EntityManager,
    validacionesInactivas?: boolean
  ) {
    const op = async (transaction: EntityManager) => {
      // VALIDACIONES
      const existeGestor =
        await this.gestorCorrespondenciaRepositorio.buscarPorId(
          idGestor,
          transaction
        )

      if (!existeGestor) {
        throw new PreconditionFailedException(
          'El gestor de correspondencia no existe o no contiene un estado valido.'
        )
      }

      if (existeGestor.estado === GestorCorrespondenciaEstado.INACTIVO) {
        return true
      }

      if (!validacionesInactivas && !existeGestor.gestorSalida) {
        const gestoresActivos =
          await this.gestorCorrespondenciaRepositorio.contarGestoresActivas(
            false,
            transaction
          )

        if (gestoresActivos <= 1) {
          throw new PreconditionFailedException(
            'No podemos inhabilitar la bandeja de correspondencia para la regional seleccionada ya que debes tener por lo menos una activa.'
          )
        }
      }

      const { tienePendientes, tareaPendiente } =
        await this.tieneCorrespondenciaPendiente(
          existeGestor.id,
          usuarioAuditoria,
          transaction
        )
      if (tienePendientes && tareaPendiente) {
        throw new PreconditionFailedException(
          `No podemos inactivar el gestor ${existeGestor.nombre}. ${tareaPendiente}`
        )
      }

      // OPERACIONES
      return await this.gestorCorrespondenciaRepositorio.actualizarEstado(
        idGestor,
        GestorCorrespondenciaEstado.INACTIVO,
        usuarioAuditoria,
        transaction
      )
    }

    return transaction
      ? await op(transaction)
      : await this.gestorCorrespondenciaRepositorio.runTransaction(op)
  }

  async buscarPorId(idGestor: string, transaction?: EntityManager) {
    return await this.gestorCorrespondenciaRepositorio.buscarPorId(
      idGestor,
      transaction
    )
  }

  async tieneCorrespondenciaPendiente(
    idGestor: string,
    idUsuario: string,
    transaction: EntityManager
  ): Promise<{ tienePendientes: boolean; tareaPendiente?: string }> {
    const participante: ParticipanteAuditoria = {
      tipo: ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA,
      datosParticipante: [
        {
          tipo: ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA,
          idTipo: idGestor,
          nombreTipo: '-',
        },
      ],
    }
    const [, count] =
      await this.participanteHojaRutaRepositorio.listarPorParticipante(
        {
          limite: 1,
          saltar: 0,
          bandeja: ParamBandeja.HOJAS_RUTA_PENDIENTES,
        },
        [],
        participante,
        idUsuario,
        transaction
      )

    if (count > 0) {
      return {
        tienePendientes: true,
        tareaPendiente:
          count === 1
            ? 'Tiene 1 hoja de ruta pendiente'
            : `Tiene ${count} hojas de ruta pendientes`,
      }
    }

    return { tienePendientes: false }
  }

  async buscarPorRegional(idRegional: string, transaction?: EntityManager) {
    return await this.gestorCorrespondenciaRepositorio.buscarGestoresPorIdRegional(
      idRegional,
      transaction
    )
  }
}
