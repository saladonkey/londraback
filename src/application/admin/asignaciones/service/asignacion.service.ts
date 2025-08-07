import { Inject, Injectable, PreconditionFailedException } from '@nestjs/common'
import { BaseService } from '../../../../common/base'
import { AsignacionRepository } from '../repository'
import {
  ParamBandeja,
  ParamTipoAsignacionCargo,
  ParamTipoParticipanteHR,
} from '../../../../common/constants/parametro.enum'
import { EntityManager } from 'typeorm'
import {
  IdRolEnum,
  ROLES_DISPONIBLES_PARA_ASIGNACION,
} from '../../../../core/authorization/rol.enum'
import { ParticipanteAuditoria } from '../../../../common/dto/abstract-controller.dto'
import { ParticipanteHojaRutaRepository } from '../../../correspondencia/hojas-ruta/repository'

type optionType = {
  key: string
  value: string
  label: string
  disabled?: boolean
  metadata?: {
    observaciones?: string[]
    [key: string]: unknown
  }
}

type optionTypeRegional = optionType & {
  metadata: {
    color: string
  }
}

@Injectable()
export class AsignacionService extends BaseService {
  constructor(
    @Inject(AsignacionRepository)
    private asignacionRepositorio: AsignacionRepository,

    @Inject(ParticipanteHojaRutaRepository)
    private participanteHojaRutaRepositorio: ParticipanteHojaRutaRepository
  ) {
    super()
  }

  async listarGestoresDisponibles(
    idUsuario: string,
    soloGestorSalida: boolean,
    soloGestorCorrespondencia: boolean,
    idGestorSeleccionado?: string,
    transaction?: EntityManager
  ): Promise<optionType[]> {
    const cargoTitular =
      await this.asignacionRepositorio.buscarCargoTitularActivo(
        idUsuario,
        transaction
      )

    if (!cargoTitular) return []

    const todosGestores =
      await this.asignacionRepositorio.listarTodosGestoresActivos(
        cargoTitular.cargo.organismo.organismoRegional.idRegional,
        soloGestorSalida,
        soloGestorCorrespondencia,
        idGestorSeleccionado,
        transaction
      )

    return todosGestores.map((gestor) => {
      return {
        key: gestor.id,
        label: gestor.nombre,
        value: gestor.id,
      }
    })
  }

  async verificaAsignacionGestor(
    idUsuario: string,
    idGestorSeleccionado: string,
    transaction?: EntityManager
  ) {
    const gestorSeleccionado = await this.listarGestoresDisponibles(
      idUsuario,
      false,
      false,
      idGestorSeleccionado,
      transaction
    )
    if (gestorSeleccionado.length === 0) {
      throw new PreconditionFailedException(
        'No se encontraron gestores disponibles para la asignación'
      )
    }
    const observaciones = gestorSeleccionado
      .filter((cargo) => cargo.disabled)
      .map((cargo) => (cargo.metadata?.observaciones || []).join('. '))
      .join('. ')

    if (observaciones) {
      throw new PreconditionFailedException(observaciones)
    }
    return gestorSeleccionado
  }

  async listarVentanillasDisponibles(
    idUsuario: string,
    idVentanillaSeleccionada?: string,
    transaction?: EntityManager
  ): Promise<optionType[]> {
    const cargoTitular =
      await this.asignacionRepositorio.buscarCargoTitularActivo(
        idUsuario,
        transaction
      )

    if (!cargoTitular) return []

    const usuarioRolList =
      await this.asignacionRepositorio.buscarUsuariosRolesActivos(idUsuario)

    const yaTieneVentanilla = usuarioRolList.some(
      (uRol) => uRol.idRol === IdRolEnum.VENTANILLA
    )

    const todasVentanillas =
      await this.asignacionRepositorio.listarTodasVentanillasActivas(
        cargoTitular.cargo.organismo.organismoRegional.idRegional,
        idVentanillaSeleccionada,
        transaction
      )

    return todasVentanillas.map((ventanilla) => {
      const observaciones: string[] = []

      if (yaTieneVentanilla) {
        observaciones.push('El usuario ya tiene asignada una ventanilla')
      }

      return {
        key: ventanilla.id,
        label: ventanilla.nombre,
        value: ventanilla.id,
        disabled: observaciones.length > 0 || undefined,
        metadata: {
          observaciones: observaciones.length > 0 ? observaciones : undefined,
        },
      }
    })
  }

  async verificaAsignacionVentanilla(
    idUsuario: string,
    idVentanillaSeleccionada: string,
    transaction?: EntityManager
  ) {
    const ventanillaSeleccionada = await this.listarVentanillasDisponibles(
      idUsuario,
      idVentanillaSeleccionada,
      transaction
    )
    if (ventanillaSeleccionada.length === 0) {
      throw new PreconditionFailedException(
        'No se encontraron ventanillas disponibles para la asignación'
      )
    }
    const observaciones = ventanillaSeleccionada
      .filter((cargo) => cargo.disabled)
      .map((cargo) => (cargo.metadata?.observaciones || []).join('. '))
      .join('. ')

    if (observaciones) {
      throw new PreconditionFailedException(observaciones)
    }
  }

  async listarCargosDisponiblesParaSecretario(
    idUsuario: string,
    idCargoSeleccionado?: string,
    transaction?: EntityManager
  ): Promise<optionType[]> {
    const cargoTitular =
      await this.asignacionRepositorio.buscarCargoTitularActivo(
        idUsuario,
        transaction
      )

    if (!cargoTitular) return []

    const usuarioSecretarioList =
      await this.asignacionRepositorio.buscarUsuariosSecretarioActivos(
        idUsuario,
        transaction
      )

    const todosCargos =
      await this.asignacionRepositorio.listarTodosCargosActivos(
        {
          idRegional: cargoTitular.cargo.organismo.organismoRegional.idRegional,
          idCargo: idCargoSeleccionado,
        },
        transaction
      )

    return todosCargos.map((cargo) => {
      const observaciones: string[] = []
      const designado = usuarioSecretarioList.some(
        (us) => us.idCargoAsignado === cargo.id
      )
      if (designado) {
        observaciones.push('La asignación ya ha sido registrada')
      }
      return {
        key: cargo.id,
        label: cargo.nombre,
        value: cargo.id,
        disabled: observaciones.length > 0 || undefined,
        metadata: {
          observaciones: idCargoSeleccionado ? observaciones : undefined,
        },
      }
    })
  }

  async verificaAsignacionSecretario(
    idUsuario: string,
    idCargoSeleccionado: string,
    transaction?: EntityManager
  ) {
    const cargoSeleccionado = await this.listarCargosDisponiblesParaSecretario(
      idUsuario,
      idCargoSeleccionado,
      transaction
    )
    if (cargoSeleccionado.length === 0) {
      throw new PreconditionFailedException(
        'No se encontraron cargos disponibles para la asignación'
      )
    }
    const observaciones = cargoSeleccionado
      .filter((cargo) => cargo.disabled)
      .map((cargo) => (cargo.metadata?.observaciones || []).join('. '))
      .join('. ')

    if (observaciones) {
      throw new PreconditionFailedException(observaciones)
    }
  }

  async listarRegionalesDisponibles(): Promise<optionTypeRegional[]> {
    const todasRegionales =
      await this.asignacionRepositorio.listarTodasRegionalesActivas()
    return todasRegionales.map((regional) => {
      return {
        key: regional.id,
        label: regional.nombre,
        value: regional.id,
        metadata: { color: regional.color },
      }
    })
  }

  async listarRolesDisponibles(idUsuario: string): Promise<optionType[]> {
    const usuarioRolList =
      await this.asignacionRepositorio.buscarUsuariosRolesActivos(idUsuario)

    const todosRoles = await this.asignacionRepositorio.listarTodosRolesActivos(
      { idRol: ROLES_DISPONIBLES_PARA_ASIGNACION }
    )
    return todosRoles.map((rol) => {
      const observaciones: string[] = []
      const rolAsignado = usuarioRolList.some((uRol) => uRol.idRol === rol.id)

      if (rolAsignado) {
        observaciones.push('La asignación ya ha sido registrada')
      }

      return {
        key: rol.id,
        label: rol.nombre,
        value: rol.id,
        disabled: observaciones.length > 0 || undefined,
        metadata: {
          observaciones: observaciones.length > 0 ? observaciones : undefined,
        },
      }
    })
  }

  async listarCargosDisponiblesParaFuncionario(
    idUsuario: string,
    idRegional: string | undefined,
    tipoAsignacion: ParamTipoAsignacionCargo,
    idCargoSeleccionado?: string,
    transaction?: EntityManager
  ): Promise<optionType[]> {
    const usuarioCargoList =
      await this.asignacionRepositorio.buscarUsuariosCargoActivos(
        idUsuario,
        transaction
      )
    const miCargoTitularActual = usuarioCargoList.find(
      (uc) => uc.tipoAsignacion === ParamTipoAsignacionCargo.TITULAR
    )
    const miCargoInterinoActual = usuarioCargoList.find(
      (uc) => uc.tipoAsignacion === ParamTipoAsignacionCargo.INTERINO
    )

    const todosCargos =
      await this.asignacionRepositorio.listarTodosCargosActivos(
        {
          idRegional,
          idCargo: idCargoSeleccionado,
        },
        transaction
      )

    // Se debe asegurar que cada cargo solo pueda tener como máximo 2 asignaciones uno de tipo TITULAR y otro de tipo INTERINO.
    return todosCargos.map((cargo) => {
      const titularAsignado = cargo.usuarioCargo.find(
        (uc) => uc.tipoAsignacion === ParamTipoAsignacionCargo.TITULAR
      )
      const interinoAsignado = cargo.usuarioCargo.find(
        (uc) => uc.tipoAsignacion === ParamTipoAsignacionCargo.INTERINO
      )

      const observaciones: string[] = []

      if (titularAsignado && interinoAsignado) {
        const seTrataDeMi = Boolean(
          (miCargoTitularActual && titularAsignado.idUsuario === idUsuario) ||
            (miCargoInterinoActual && interinoAsignado.idUsuario === idUsuario)
        )
        if (!seTrataDeMi) {
          observaciones.push(
            'El cargo ya ha sido designado como TITULAR y como INTERINO'
          )
        }
      }

      if (tipoAsignacion === ParamTipoAsignacionCargo.TITULAR) {
        const seTrataDeMiCargoTitular = Boolean(
          miCargoTitularActual && titularAsignado?.idUsuario === idUsuario
        )
        if (titularAsignado && !seTrataDeMiCargoTitular) {
          observaciones.push('El cargo ya ha sido designado como TITULAR')
        }
      }

      if (tipoAsignacion === ParamTipoAsignacionCargo.INTERINO) {
        const seTrataDeMiCargoTitular = Boolean(
          miCargoTitularActual && titularAsignado?.idUsuario === idUsuario
        )
        if (seTrataDeMiCargoTitular) {
          observaciones.push(
            'No puedes asignarte como INTERINO de tu propio cargo TITULAR'
          )
        }
      }

      return {
        key: cargo.id,
        label: `${cargo.nombre} - ${cargo.numeroAsignacion}`,
        value: cargo.id,
        disabled: observaciones.length > 0 || undefined,
        metadata: {
          observaciones: idCargoSeleccionado ? observaciones : undefined,
        },
      }
    })
  }

  async verificaAsignacionFuncionario(
    idUsuario: string,
    idRegional: string | undefined,
    tipoAsignacion: ParamTipoAsignacionCargo,
    idCargoSeleccionado: string,
    transaction?: EntityManager
  ) {
    const cargoSeleccionado = await this.listarCargosDisponiblesParaFuncionario(
      idUsuario,
      idRegional,
      tipoAsignacion,
      idCargoSeleccionado,
      transaction
    )
    if (cargoSeleccionado.length === 0) {
      throw new PreconditionFailedException(
        'No se encontraron cargos disponibles para la asignación'
      )
    }
    const observaciones = cargoSeleccionado
      .filter((cargo) => cargo.disabled)
      .map((cargo) => (cargo.metadata?.observaciones || []).join('. '))
      .join('. ')

    if (observaciones) {
      throw new PreconditionFailedException(observaciones)
    }
  }

  async listarOrganismosDisponiblesParaComision(
    idUsuario: string,
    idRegional: string,
    idOrganismoSeleccionado?: string,
    transaction?: EntityManager
  ): Promise<optionType[]> {
    const usuarioCargoList =
      await this.asignacionRepositorio.buscarUsuariosCargoActivos(
        idUsuario,
        transaction
      )
    const miCargoTitularActual = usuarioCargoList.find(
      (uc) => uc.tipoAsignacion === ParamTipoAsignacionCargo.TITULAR
    )

    const misComisionesActivas =
      await this.asignacionRepositorio.buscarComisionesActivas(
        idUsuario,
        transaction
      )

    const todosOrganismos =
      await this.asignacionRepositorio.listarTodosOrganismosActivos(
        {
          idRegional,
          idOrganismo: idOrganismoSeleccionado,
        },
        transaction
      )

    const NRO_MAXIMO_COMISIONES = 1

    return todosOrganismos.map((organismo) => {
      const observaciones: string[] = []

      if (misComisionesActivas.length > NRO_MAXIMO_COMISIONES) {
        observaciones.push(
          `Se superó el número máximo de comisiones (cantidad máxima: ${NRO_MAXIMO_COMISIONES})`
        )
      }

      if (miCargoTitularActual?.cargo.idOrganismo === organismo.id) {
        observaciones.push(
          'No puedes asignarte como COMISIÓN de tu propio organismo (organismo al que pertenece tu propio cargo TITULAR)'
        )
      }

      return {
        key: organismo.id,
        label: `${organismo.nombre} - ${organismo.sigla}`,
        value: organismo.id,
        disabled: observaciones.length > 0 || undefined,
        metadata: {
          observaciones: idOrganismoSeleccionado ? observaciones : undefined,
        },
      }
    })
  }

  async verificaAsignacionComision(
    idUsuario: string,
    idOrganismoSeleccionado: string,
    transaction?: EntityManager
  ) {
    const organismo = await this.asignacionRepositorio.buscarOrganismoActivo(
      idOrganismoSeleccionado,
      transaction
    )
    if (!organismo?.organismoRegional) {
      throw new PreconditionFailedException(
        'El organismo no existe o no cuenta con una regional activa'
      )
    }
    const organismoSeleccionado =
      await this.listarOrganismosDisponiblesParaComision(
        idUsuario,
        organismo.organismoRegional.idRegional,
        idOrganismoSeleccionado,
        transaction
      )
    if (organismoSeleccionado.length === 0) {
      throw new PreconditionFailedException(
        'No se encontraron organismos disponibles para la asignación'
      )
    }
    const observaciones = organismoSeleccionado
      .filter((cargo) => cargo.disabled)
      .map((cargo) => (cargo.metadata?.observaciones || []).join('. '))
      .join('. ')

    if (observaciones) {
      throw new PreconditionFailedException(observaciones)
    }
  }

  async tieneTareasPendientes(
    idUsuario: string,
    idCargo: string,
    transaction?: EntityManager
  ): Promise<{ tienePendientes: boolean; tareaPendiente?: string }> {
    const participante: ParticipanteAuditoria = {
      tipo: ParamTipoParticipanteHR.CARGO,
      datosParticipante: [
        {
          tipo: ParamTipoParticipanteHR.CARGO,
          idTipo: idCargo,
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
        [idCargo],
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
            : `Tienes ${count} hojas de ruta pendientes`,
      }
    }

    return { tienePendientes: false }
  }
}
