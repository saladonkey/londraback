import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { BaseService } from '../../../../common/base'
import { EntityManager } from 'typeorm'
import { RegionalRepository } from '../repository'
import { ActualizarRegionalDto } from '../dto/crear-regional.dto'
import { Messages } from '../../../../common/constants/response-messages'
import {
  NOMBRE_GESTOR_DE_SALIDA,
  RegionalEstado,
  SUFIJO_GESTOR_CORRESPONDENCIA,
} from '../constant'
import { FiltrosRegionalDto } from '../dto/filtro-regional.dto'
import { GestorCorrespondenciaService } from '../../gestores-correspondencia/service'
import { ParametroService } from '../../../parametricas/service'
import { GrupoParam } from '../../../../common/constants/parametro.enum'
import { ListaRegionalesRespuestaDto } from '../dto/respuesta/respuesta-regionales.dto'

@Injectable()
export class RegionalService extends BaseService {
  constructor(
    @Inject(RegionalRepository)
    private regionalRepositorio: RegionalRepository,
    private gestorCorrespondenciaServicio: GestorCorrespondenciaService,
    private parametroServicio: ParametroService
  ) {
    super()
  }

  async crearRegional(
    datos: {
      nombre: string
      color: string
      sigla: string
    },
    usuarioAuditoria: string
  ) {
    /// VALIDACIONES
    const regionalRepetido = await this.regionalRepositorio.buscarNombre(
      datos.nombre
    )
    const regionalSiglaRepetido = await this.regionalRepositorio.buscarPorSigla(
      datos.sigla
    )
    if (regionalRepetido || regionalSiglaRepetido) {
      throw new ConflictException(
        'Ya existe una regional registrada con el mismo nombre o sigla, revisa e intenta nuevamente.'
      )
    }

    const coloresRegional =
      await this.parametroServicio.buscarParametrosPorGrupo(
        GrupoParam.COLOR_REGIONAL
      )

    const existeCodigo = coloresRegional.some(
      (obj) => obj.codigo === datos.color
    )
    if (!existeCodigo) {
      throw new ConflictException('El color ingresado no es válido')
    }

    const codColorTemaRepetido =
      await this.regionalRepositorio.buscarPorCodColorTema(datos.color)
    if (codColorTemaRepetido) {
      throw new ConflictException('Ya existe una regional con el mismo color')
    }

    /// OPERACIONES
    const op = async (transaction: EntityManager) => {
      const nuevaRegional = await this.regionalRepositorio.crear(
        datos,
        usuarioAuditoria,
        transaction
      )

      await this.gestorCorrespondenciaServicio.crear(
        {
          nombre: `${datos.nombre} - ${SUFIJO_GESTOR_CORRESPONDENCIA}`, // El nombre del gestor es la misma que de la regional
          idRegional: nuevaRegional.id,
        },
        usuarioAuditoria,
        transaction
      )

      // CREAR GESTOR DE SALIDA
      await this.gestorCorrespondenciaServicio.crear(
        {
          nombre: `${datos.nombre} - ${NOMBRE_GESTOR_DE_SALIDA}`,
          idRegional: nuevaRegional.id,
          gestorSalida: true,
        },
        usuarioAuditoria,
        transaction
      )

      return nuevaRegional
    }

    return await this.regionalRepositorio.runTransaction(op)
  }

  async listar(paginacionQueryDto: FiltrosRegionalDto) {
    const result = await this.regionalRepositorio.listar(paginacionQueryDto)

    const datosRegionales: ListaRegionalesRespuestaDto[] = result[0].map(
      (regional) => {
        const gestorCorrespondencia = regional.gestorCorrespondencia.find(
          (gestor) => !gestor.gestorSalida
        )

        const gestorSalida = regional.gestorCorrespondencia.find(
          (gestor) => gestor.gestorSalida
        )

        return {
          estado: regional.estado,
          id: regional.id,
          nombre: regional.nombre,
          sigla: regional.sigla,
          color: regional.color,
          gestorCorrespondencia: gestorCorrespondencia,
          gestorSalida: gestorSalida,
        } as unknown as ListaRegionalesRespuestaDto
      }
    )

    const respuesta: [ListaRegionalesRespuestaDto[], number] = [
      datosRegionales,
      result[1],
    ]

    return respuesta
  }

  async listarConSinTruncamientoNombre(truncarNombre = false) {
    const result =
      await this.regionalRepositorio.listarConSinTruncamientoNombre(
        truncarNombre
      )

    return result
  }

  async actualizarRegional(
    id: string,
    datos: ActualizarRegionalDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    // VALIDACIONES
    const regionalExistente = await this.regionalRepositorio.buscarPorId(
      id,
      transaction
    )
    if (!regionalExistente) {
      throw new NotFoundException(Messages.EXCEPTION_DEFAULT)
    }

    if (datos.nombre !== regionalExistente.nombre) {
      // Verifica si existe otra regional con el nuevo nombre
      const regionalRepetida = await this.regionalRepositorio.buscarNombre(
        datos.nombre,
        transaction
      )

      if (regionalRepetida) {
        throw new ConflictException(
          'Ya existe una regional con el mismo Nombre.'
        )
      }
    }

    if (datos.sigla !== regionalExistente.sigla) {
      // Verifica si existe otra regional con la nueva sigla
      const regionalRepetida = await this.regionalRepositorio.buscarPorSigla(
        datos.sigla,
        transaction
      )

      if (regionalRepetida) {
        throw new ConflictException(
          'Ya existe una regional con la misma Sigla.'
        )
      }
    }

    if (datos.color !== regionalExistente.color) {
      // Verifica si existe otra regional con el nuevo color
      const regionalRepetida =
        await this.regionalRepositorio.buscarPorCodColorTema(
          datos.color,
          transaction
        )

      if (regionalRepetida) {
        throw new ConflictException(
          'Ya existe una regional con el mismo Color.'
        )
      }
    }

    // OPERACIONES
    const op = async (transaction: EntityManager) => {
      // Actualiza la entidad Regional con los datos proporcionados
      await this.regionalRepositorio.actualizar(
        id,
        {
          nombre: datos.nombre,
          sigla: datos.sigla,
          color: datos.color,
        },
        usuarioAuditoria,
        transaction
      )

      const gestores =
        await this.gestorCorrespondenciaServicio.buscarPorRegional(
          id,
          transaction
        )

      for (const gestor of gestores) {
        const nombreGestor = gestor.gestorSalida
          ? `${datos.nombre} - ${NOMBRE_GESTOR_DE_SALIDA}`
          : `${datos.nombre} - ${SUFIJO_GESTOR_CORRESPONDENCIA}`

        await this.gestorCorrespondenciaServicio.actualizarDatosGestorPorId(
          gestor.id,
          {
            nombre: nombreGestor, // El nombre del gestor es la misma que de la regional
            estado: datos.estadoGestor,
          },
          usuarioAuditoria,
          transaction
        )
      }

      return { id }
    }

    return transaction
      ? await op(transaction)
      : await this.regionalRepositorio.runTransaction(op)
  }

  async activar(
    idRegional: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    // VALIDACIONES
    const regional = await this.regionalRepositorio.buscarPorId(
      idRegional,
      transaction
    )
    if (!regional) {
      throw new NotFoundException(Messages.REGIONAL_NOT_FOUND)
    }

    // OPERACIONES
    const op = async (transaction: EntityManager) => {
      await this.regionalRepositorio.actualizarEstado(
        idRegional,
        { estado: RegionalEstado.ACTIVO },
        usuarioAuditoria,
        transaction
      )
      return {
        id: idRegional,
      }
    }

    return transaction
      ? await op(transaction)
      : await this.regionalRepositorio.runTransaction(op)
  }

  async inactivar(
    idRegional: string,
    usuarioAuditoria: string,
    transaction?: EntityManager,
    validacionesInactivas?: boolean
  ) {
    // VALIDACIONES
    const regional = await this.regionalRepositorio.buscarPorId(
      idRegional,
      transaction
    )
    if (!regional) {
      throw new NotFoundException(Messages.EXCEPTION_DEFAULT)
    }

    if (!validacionesInactivas) {
      const regionalesActivas =
        await this.regionalRepositorio.contarRegionalesActivas()

      if (regionalesActivas <= 1) {
        throw new ConflictException(
          'No podemos inhabilitar la bandeja de correspondencia para la regional seleccionada ya que debes tener por lo menos una activa.'
        )
      }
    }

    const op = async (transaction: EntityManager) => {
      // OPERACIONES
      await this.regionalRepositorio.actualizarEstado(
        idRegional,
        { estado: RegionalEstado.INACTIVO },
        usuarioAuditoria,
        transaction
      )

      // actualizamos el estado del gestor de correspondencia
      for (const gestor of regional.gestorCorrespondencia) {
        await this.gestorCorrespondenciaServicio.inactivar(
          gestor.id,
          usuarioAuditoria,
          transaction,
          validacionesInactivas
        )
      }

      return {
        id: idRegional,
      }
    }

    return transaction
      ? await op(transaction)
      : await this.regionalRepositorio.runTransaction(op)
  }

  async inactivarRegionalesExceptoUna(
    idRegional: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const regionalesActivas =
      await this.regionalRepositorio.listarDatosGenerales(transaction)

    const regionalesActivasFiltradas = regionalesActivas.filter(
      (regional) => regional.id !== idRegional
    )

    if (regionalesActivasFiltradas.length === 0) {
      return {
        id: idRegional,
      }
    }

    // OPERACIONES
    const op = async (transaction: EntityManager) => {
      for (const regional of regionalesActivasFiltradas) {
        await this.regionalRepositorio.actualizarEstado(
          regional.id,
          { estado: RegionalEstado.INACTIVO },
          usuarioAuditoria,
          transaction
        )

        // actualizamos el estado del gestor de correspondencia
        for (const gestor of regional.gestorCorrespondencia) {
          await this.gestorCorrespondenciaServicio.inactivar(
            gestor.id,
            usuarioAuditoria,
            transaction
          )
        }
      }

      return {
        id: idRegional,
      }
    }

    return transaction
      ? await op(transaction)
      : await this.regionalRepositorio.runTransaction(op)
  }

  async buscarPorId(id: string, transaction?: EntityManager) {
    return await this.regionalRepositorio.buscarPorId(id, transaction)
  }

  async listarColores() {
    const todosColores = await this.parametroServicio.buscarParametrosPorGrupo(
      GrupoParam.COLOR_REGIONAL
    )
    return await this.regionalRepositorio.listarColoresDisponibles(todosColores)
  }

  async buscarPorCargo(idCargo: string) {
    return await this.regionalRepositorio.buscarPorCargo(idCargo)
  }
}
