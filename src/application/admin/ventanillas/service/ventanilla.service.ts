import {
  ConflictException,
  Inject,
  NotFoundException,
  PreconditionFailedException,
  forwardRef,
} from '@nestjs/common'
import { BaseService } from '../../../../common/base'
import { EntityManager } from 'typeorm'
import { CrearVentanillaDto } from '../dto'
import { VentanillaRepository } from '../repository'
import { ActualizarVentanillaDto } from '../dto/actualizar-ventanilla-dto'
import { Messages } from '../../../../common/constants/response-messages'
import { VentanillaEstado } from '../constant'
import { FiltrosVentanillaDto } from '../dto/filtro-ventanilla.dto'
import { REGIONAL_CERO, VENTANILLA_DIGITAL } from '../../../../common/constants'
import { RegionalService } from '../../regionales/service'
import { EntidadService } from '../../entidades/service'
import { TipoInstancia } from '../../entidades/constant'

export class VentanillaService extends BaseService {
  constructor(
    @Inject(VentanillaRepository)
    private ventanillaRepositorio: VentanillaRepository,
    @Inject(forwardRef(() => EntidadService))
    private entidadServicio: EntidadService,
    private regionalServicio: RegionalService
  ) {
    super()
  }

  async runTransaction<T>(op: (entityManager: EntityManager) => Promise<T>) {
    return await this.ventanillaRepositorio.runTransaction<T>(op)
  }

  async contarVentanillasActivas(): Promise<number> {
    return await this.ventanillaRepositorio.contarVentanillasActivas()
  }

  async crearVentanilla(datos: CrearVentanillaDto, usuarioAuditoria: string) {
    // VALIDACIONES
    const ventanillaRepetida = await this.ventanillaRepositorio.buscarNombre(
      datos.nombre,
      datos.idRegional ?? REGIONAL_CERO
    )

    if (ventanillaRepetida) {
      throw new ConflictException(
        'Ya existe una ventanilla registrada con el mismo nombre, revisa e intenta nuevamente.'
      )
    }

    const ventanillaDirrecionRepetida =
      await this.ventanillaRepositorio.buscarPorDireccion(
        datos.direccion,
        datos.idRegional ?? REGIONAL_CERO
      )

    if (ventanillaDirrecionRepetida) {
      throw new ConflictException(
        'Ya existe una ventanilla con la misma dirección'
      )
    }

    const buscarEntidad = await this.entidadServicio.buscarEntidadConfigurada()
    if (
      buscarEntidad?.tipoInstancia === TipoInstancia.NACIONAL &&
      datos.idRegional &&
      datos.idRegional !== REGIONAL_CERO
    ) {
      throw new ConflictException(
        'La entidad configurada es de tipo Nacional, no se puede asignar una regional.'
      )
    }

    if (
      buscarEntidad?.tipoInstancia === TipoInstancia.REGIONAL &&
      datos.idRegional === null
    ) {
      throw new ConflictException(
        'Se debe selecionar una regional para la creación de la ventanilla.'
      )
    }

    if (datos.idRegional) {
      const verificarRegional = await this.regionalServicio.buscarPorId(
        datos.idRegional
      )
      if (!verificarRegional) {
        throw new NotFoundException(
          'La regional no existe, revisa e intenta nuevamente.'
        )
      }
    }

    if (!datos.idRegional) {
      datos.idRegional = REGIONAL_CERO
    }

    const op = async (transaction: EntityManager) => {
      // OPERACIONES
      return await this.ventanillaRepositorio.crear(
        datos,
        usuarioAuditoria,
        transaction
      )
    }

    return await this.ventanillaRepositorio.runTransaction(op)
  }

  async listar(paginacionQueryDto: FiltrosVentanillaDto) {
    if (!paginacionQueryDto.idRegional && paginacionQueryDto.idCargoTitular) {
      const regional = await this.regionalServicio.buscarPorCargo(
        paginacionQueryDto.idCargoTitular
      )
      paginacionQueryDto.idRegional = regional?.id || '-1'
    }
    return await this.ventanillaRepositorio.listar(paginacionQueryDto)
  }

  async listarTodasVentanillas(
    mostrarVentanillaDigital: boolean,
    transaction?: EntityManager
  ) {
    return await this.ventanillaRepositorio.listarTodasVentanillas(
      mostrarVentanillaDigital,
      transaction
    )
  }

  async actualizarVentanilla(
    id: string,
    datos: ActualizarVentanillaDto,
    usuarioAuditoria: string
  ) {
    // VALIDACIONES
    const ventaillaExistente = await this.ventanillaRepositorio.buscarPorId(id)
    if (!ventaillaExistente) {
      throw new NotFoundException(Messages.EXCEPTION_DEFAULT)
    }
    if (datos.nombre !== ventaillaExistente.nombre) {
      // Verifica si existe otra regional con el nuevo nombre
      const ventanillaRepetida = await this.ventanillaRepositorio.buscarNombre(
        datos.nombre,
        datos.idRegional
      )

      if (ventanillaRepetida) {
        throw new ConflictException(
          'Ya existe una ventanilla registrada con el mismo nombre, revisa e intenta nuevamente.'
        )
      }
    }
    if (datos.direccion !== ventaillaExistente.direccion) {
      // Verifica si existe otra regional con la nueva sigla
      const ventanillaRepetida =
        await this.ventanillaRepositorio.buscarPorDireccion(
          datos.direccion,
          datos.idRegional
        )

      if (ventanillaRepetida) {
        throw new ConflictException(
          'Ya existe una ventanilla con la misma dirección.'
        )
      }
    }
    if (id === VENTANILLA_DIGITAL) {
      throw new ConflictException('No es posible editar esta ventanilla.')
    }

    // OPERACIONES
    const op = async (transaction: EntityManager) => {
      await this.ventanillaRepositorio.actualizar(
        id,
        datos,
        usuarioAuditoria,
        transaction
      )
      return { id }
    }

    return await this.ventanillaRepositorio.runTransaction(op)
  }

  async activar(idVentanilla: string, usuarioAuditoria: string) {
    // VALIDACIONES
    const ventanilla =
      await this.ventanillaRepositorio.buscarPorId(idVentanilla)

    if (!ventanilla) {
      throw new NotFoundException(Messages.EXCEPTION_DEFAULT)
    }

    // OPERACIONES
    const op = async (transaction: EntityManager) => {
      await this.ventanillaRepositorio.activarEstado(
        idVentanilla,
        { estado: VentanillaEstado.ACTIVO },
        usuarioAuditoria,
        transaction
      )
      return {
        id: idVentanilla,
        estado: { estado: VentanillaEstado },
      }
    }

    return await this.ventanillaRepositorio.runTransaction(op)
  }

  async inactivar(idVentanilla: string, usuarioAuditoria: string) {
    // VALIDACIONES
    const ventanilla =
      await this.ventanillaRepositorio.buscarPorId(idVentanilla)

    if (!ventanilla) {
      throw new NotFoundException(Messages.EXCEPTION_DEFAULT)
    }

    // OPERACIONES
    const op = async (transaction: EntityManager) => {
      await this.ventanillaRepositorio.inactivarEstado(
        idVentanilla,
        { estado: VentanillaEstado.INACTIVO },
        usuarioAuditoria,
        transaction
      )
      return {
        id: idVentanilla,
        estado: { estado: VentanillaEstado },
      }
    }

    return await this.ventanillaRepositorio.runTransaction(op)
  }

  async buscarPorId(id: string) {
    const ventanilla = await this.ventanillaRepositorio.buscarPorId(id)
    if (!ventanilla) {
      throw new PreconditionFailedException(Messages.VENTANILLA_NOT_FOUND)
    }
    return ventanilla
  }

  async obtenerPorIdConOrganismo(id: string) {
    return await this.ventanillaRepositorio.buscarPorIdConOrganismo(id)
  }

  async listarVentanillasPorOrganismo(idOrganismo: string) {
    const ventanillas =
      await this.ventanillaRepositorio.buscarVentanillasPorOrganismo(
        idOrganismo
      )
    return ventanillas
  }

  async actualizarRegionalVentanillas(
    idRegional: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    // LOS PENDIENTES SE VERIFICAN EN LA FUNCIÓN PADRE
    // OPERACIONES
    const op = async (transaction: EntityManager) => {
      return await this.ventanillaRepositorio.actualizarRegionalVentanillas(
        idRegional,
        usuarioAuditoria,
        transaction
      )
    }

    return transaction
      ? await op(transaction)
      : await this.ventanillaRepositorio.runTransaction(op)
  }

  async obtenerVentanillaDigital(transaction?: EntityManager) {
    return await this.ventanillaRepositorio.buscarVentanillaDigital(transaction)
  }
}
