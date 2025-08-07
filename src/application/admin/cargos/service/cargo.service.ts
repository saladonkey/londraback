import { EntityManager } from 'typeorm'
import { BaseService } from '../../../../common/base'
import { PaginacionQueryDto } from '../../../../common/dto/paginacion-query.dto'
import { Inject, Injectable, PreconditionFailedException } from '@nestjs/common'
import { RespuestaCargosDto } from '../dto'
import { ParamModalidadCargo } from '../../../../common/constants/parametro.enum'
import { CargoRepository, ConsultaCargoRepository } from '../repository'
import { CargoEstado } from '../constant'
import { ParamTipoCargo } from '../../../../common/constants/parametro.enum'
import { Messages } from '../../../../common/constants/response-messages'
import { LIMITE_OPCIONES_SELECT } from '../../../../common/constants'
import { UtilService } from '../../../../common/lib/util.service'

@Injectable()
export class CargoService extends BaseService {
  constructor(
    @Inject(ConsultaCargoRepository)
    private consultaCargoRepositorio: ConsultaCargoRepository,

    @Inject(CargoRepository)
    private cargoRepositorio: CargoRepository
  ) {
    super()
  }

  async listarCargos(paginacionQueryDto: PaginacionQueryDto) {
    const [rows, count] =
      await this.consultaCargoRepositorio.listarCargos(paginacionQueryDto)

    const respuesta: RespuestaCargosDto[] = []

    rows.forEach((cargo) => {
      //para el select que asigna cargos a cada usuario con validacion
      respuesta.push({
        estado: cargo.estado,
        id: cargo.id,
        nombre: cargo.nombre,
        tipo: cargo.tipo,
        modalidad: cargo.modalidad,
        idOrganismo: cargo.idOrganismo,
        nombreOrganismo: cargo.organismo.nombre,
        estadoOrganismo: cargo.organismo.estado,
        idRegional: cargo.organismo.organismoRegional.idRegional,
        nombreRegional: cargo.organismo.organismoRegional.regional.nombre,
        estadoRegional: cargo.organismo.organismoRegional.regional.estado,
        colorRegional: cargo.organismo.organismoRegional.regional.color,
        numeroAsignacion: cargo.numeroAsignacion,
        designaciones: cargo.usuarioCargo.map((uc) => {
          return {
            nombre: UtilService.armarNombreCompleto(uc.usuario.persona),
            tipo: uc.tipoAsignacion,
            estado: uc.estado,
          }
        }),
      })
    })

    const respuestaPaginada: [RespuestaCargosDto[], number] = [respuesta, count]
    return respuestaPaginada
  }

  async listarCargosParaAplicarFiltros(idRegional?: string) {
    const todosCargos =
      await this.consultaCargoRepositorio.listarTodosActivos(idRegional)

    return todosCargos.map((cargo) => {
      return {
        key: cargo.id,
        label: `${cargo.nombre} - ${cargo.numeroAsignacion}`,
        value: cargo.id,
        metadata: {
          idOrganismo: cargo.organismo.id,
        },
      }
    })
  }

  async listarCargosConSinUsuariosAsignados(
    filtro?: string,
    idRegional?: string,
    transaction?: EntityManager
  ) {
    return await this.consultaCargoRepositorio.listarCargosConSinUsuariosAsignados(
      LIMITE_OPCIONES_SELECT,
      filtro,
      idRegional,
      transaction
    )
  }

  async obtenerCargoPorId(idCargo: string, transaction?: EntityManager) {
    const cargo = await this.consultaCargoRepositorio.buscarPorId(
      idCargo,
      transaction
    )
    return cargo
  }

  async crearCargo(
    datos: {
      nombre: string
      numeroAsignacion: string
      tipo: ParamTipoCargo
      modalidad: ParamModalidadCargo
      idOrganismo: string
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    if (
      !datos.numeroAsignacion ||
      isNaN(Number(datos.numeroAsignacion)) ||
      Number(datos.numeroAsignacion) <= 0
    ) {
      throw new PreconditionFailedException(
        'El numero de asignación no es valido.'
      )
    }

    // VALIDACIONES
    await this.validacionesCrearActualizarCargo(
      datos.numeroAsignacion,
      datos.tipo,
      datos.modalidad
    )

    // OPERACIONES
    return await this.cargoRepositorio.crear(
      {
        nombre: datos.nombre,
        numeroAsignacion: datos.numeroAsignacion,
        tipo: datos.tipo,
        modalidad: datos.modalidad,
        idOrganismo: datos.idOrganismo,
      },
      usuarioAuditoria,
      transaction
    )
  }

  async actualizarCargo(
    idCargo: string,
    datos: {
      nombre: string
      numeroAsignacion: string
      tipo: ParamTipoCargo
      modalidad: ParamModalidadCargo
      idOrganismo: string
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    if (
      !datos.numeroAsignacion ||
      isNaN(Number(datos.numeroAsignacion)) ||
      Number(datos.numeroAsignacion) <= 0
    ) {
      throw new PreconditionFailedException(
        'El numero de asignación no es valido.'
      )
    }
    // VALIDACIONES
    const cargoExiste = await this.consultaCargoRepositorio.buscarPorId(idCargo)
    if (!cargoExiste) {
      throw new PreconditionFailedException(Messages.CARGO_NOT_FOUND)
    }
    await this.validacionesCrearActualizarCargo(
      datos.numeroAsignacion,
      datos.tipo,
      datos.modalidad,
      idCargo
    )
    // OPERACIONES
    return await this.cargoRepositorio.actualizar(
      idCargo,
      {
        nombre: datos.nombre,
        numeroAsignacion: datos.numeroAsignacion,
        tipo: datos.tipo,
        modalidad: datos.modalidad,
        idOrganismo: datos.idOrganismo,
      },
      usuarioAuditoria,
      transaction
    )
  }

  private async validacionesCrearActualizarCargo(
    numeroAsignacion: string,
    tipoCargo: ParamTipoCargo,
    modalidad: ParamModalidadCargo,
    idCargo?: string
  ) {
    const existeCargoMae = await this.consultaCargoRepositorio.buscarCargoMAE()
    if (
      tipoCargo === ParamTipoCargo.MAE &&
      existeCargoMae &&
      existeCargoMae.id !== idCargo
    ) {
      throw new PreconditionFailedException(Messages.CARGO_MAE_REPEATED)
    }

    const existeModalidadAndNumeroAsignacion =
      await this.consultaCargoRepositorio.buscarModalidadAndNumeroAsignacion(
        numeroAsignacion,
        modalidad,
        // organismo.organismoRegional.idRegional,
        idCargo
      )
    const valueModalidad =
      modalidad === ParamModalidadCargo.A_PLAZO_FIJO
        ? 'A plazo fijo'
        : modalidad === ParamModalidadCargo.CONDICIONAL_EVENTUAL
          ? 'Condicional o eventual'
          : modalidad === ParamModalidadCargo.POR_REALIZACION_SERVICIO
            ? 'Por realización de servicio'
            : modalidad === ParamModalidadCargo.POR_TEMPORADA
              ? 'Por temporada'
              : 'Tiempo indefinido'
    if (existeModalidadAndNumeroAsignacion) {
      throw new PreconditionFailedException(
        `Ya existe un cargo de la modalidad "${valueModalidad}" con el mismo número de asignación.`
      )
    }
  }

  async inactivarCargo(
    idCargo: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    // VALIDACIONES
    const cargoExiste = await this.consultaCargoRepositorio.buscarPorId(idCargo)
    if (!cargoExiste) {
      throw new PreconditionFailedException(Messages.CARGO_NOT_FOUND)
    }
    // OPERACIONES
    return await this.cargoRepositorio.actualizar(
      idCargo,
      { estado: CargoEstado.INACTIVO },
      usuarioAuditoria,
      transaction
    )
  }

  async activarCargo(
    idCargo: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    // VALIDACIONES
    const cargoExiste = await this.consultaCargoRepositorio.buscarPorId(idCargo)
    if (!cargoExiste) {
      throw new PreconditionFailedException(Messages.CARGO_NOT_FOUND)
    }
    // OPERACIONES
    return await this.cargoRepositorio.actualizar(
      idCargo,
      { estado: CargoEstado.ACTIVO },
      usuarioAuditoria,
      transaction
    )
  }

  async buscarPorId(idCargo: string, transaction?: EntityManager) {
    return await this.consultaCargoRepositorio.buscarPorId(idCargo, transaction)
  }

  async obtenerCargosPorOrganismo(
    idOrganismo: string,
    excluirJefes: boolean,
    transaction?: EntityManager
  ) {
    return await this.cargoRepositorio.obtenerCargosPorOrganismo(
      idOrganismo,
      excluirJefes,
      transaction
    )
  }

  async obtenerCargosJerarquicosTodosLosNiveles(
    idRegional: string | null,
    transaction?: EntityManager
  ) {
    return await this.cargoRepositorio.obtenerCargosJerarquicosTodosLosNiveles(
      idRegional,
      transaction
    )
  }

  async obtenerCargosJerarquicosSoloDePrimerNivel(
    idOrganismoInicial: string,
    transaction?: EntityManager
  ) {
    return await this.cargoRepositorio.obtenerCargosJerarquicosSoloDePrimerNivel(
      idOrganismoInicial,
      transaction
    )
  }

  async obtenerCargosConUsuariosPorRegional(
    idRegional: string,
    filtro?: string,
    transaction?: EntityManager
  ) {
    return await this.consultaCargoRepositorio.buscarCargosConUsuariosPorRegional(
      idRegional,
      filtro,
      transaction
    )
  }
}
