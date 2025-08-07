import {
  Inject,
  Injectable,
  PreconditionFailedException,
  Query,
} from '@nestjs/common'
import { BaseService } from '../../../../common/base'
import { EntityManager } from 'typeorm'
import {
  FiltrosListarOrganismosDto,
  CrearOrganismoDto,
  ActualizarOrganismoDto,
} from '../dto'
import { Messages } from '../../../../common/constants/response-messages'
import { Organismo } from '../entity'
import {
  nodoOrganigramaType,
  respuestaTreeOrganigramaType,
} from '../dto/nodo-organigrama.dto'
import { CrearOrganismoRegionalDto } from '../dto'
import { ValidacionesCrearActualizarOrganismoDto } from '../dto/crear-organismo.dto'
import {
  ENTIDAD_CERO,
  REGIONAL_CERO,
  SEPARADOR_CITES,
  Status,
} from '../../../../common/constants'
import { OrganismoRegionalRepository, OrganismoRepository } from '../repository'
import { RegionalService } from '../../regionales/service'
import { VentanillaService } from '../../ventanillas/service'
import { TipoInstancia } from '../../entidades/constant'
import { Entidad } from '../../entidades/entity'
import { HojaRutaRepository } from '../../../correspondencia/hojas-ruta/repository'
import {
  ESTADOS_HOJAS_RUTA_PENDIENTES,
  OrigenHojaRuta,
} from '../../../correspondencia/hojas-ruta/constant'
import { ESTADOS_DOCUMENTOS_PENDIENTES_CAMBIO_ENTIDAD } from '../../../correspondencia/documentos/constant'
import { DocumentoRepository } from '../../../correspondencia/documentos/repository'
import { OrganismoEstado } from '../constant'

export type listaOrganismo = Organismo & {
  ubicacion: string
  idRegional: string
  nombreRegional: string
  colorRegional: string
  estadoRegional: string
  padre?: Organismo
}

@Injectable()
export class OrganismoService extends BaseService {
  constructor(
    @Inject(OrganismoRepository)
    private organismoRepositorio: OrganismoRepository,
    @Inject(OrganismoRegionalRepository)
    private organismoRegionalRepositorio: OrganismoRegionalRepository,
    @Inject(HojaRutaRepository)
    private hojaRutaRepositorio: HojaRutaRepository,
    @Inject(DocumentoRepository)
    private documentoRepositorio: DocumentoRepository,

    private regionalServicio: RegionalService,
    private ventanillaServicio: VentanillaService
  ) {
    super()
  }

  async listarUnidadesOrganizacionales(
    @Query() paginacionQueryDto: FiltrosListarOrganismosDto
  ) {
    return await this._listar(paginacionQueryDto)
  }

  async listarOrganismosParaAplicarFiltros(idRegional?: string) {
    const todosOrganismos =
      await this.organismoRepositorio.listarTodosActivos(idRegional)

    return todosOrganismos.map((organismo) => {
      return {
        key: organismo.id,
        label: `${organismo.nombre} - ${organismo.sigla}`,
        value: organismo.id,
      }
    })
  }

  async listar(@Query() paginacionQueryDto: FiltrosListarOrganismosDto) {
    const [rows, count] = await this._listar(paginacionQueryDto)

    const entidad = await this.organismoRepositorio.buscarEntidad()
    if (!entidad) {
      throw new PreconditionFailedException(Messages.ENTIDAD_NOT_FOUND)
    }
    if (!entidad.completado) {
      throw new PreconditionFailedException(Messages.ENTIDAD_NOT_CONFIGURED)
    }
    const response = await Promise.all(
      rows.map(async (item: Organismo) => {
        return {
          estado: item.estado,
          estadoRegional: item.organismoRegional?.regional?.estado,
          id: item.id,
          nombre: item.nombre,
          sigla: item.sigla,
          idOrganismoPadre: item.idOrganismoPadre,
          idRegional: item.organismoRegional?.regional?.id,
          nombreRegional: item.organismoRegional?.regional?.nombre,
          colorRegional: item.organismoRegional?.regional?.color,
          ubicacion: await this.generarSiglaRaiz(item.id, entidad),
          padre: {
            id: item.padre?.id,
            sigla: item.padre?.sigla,
            nombre: item.padre?.nombre,
          },
        } as listaOrganismo
      })
    )
    const respuesta: [listaOrganismo[], number] = [response, count]
    return respuesta
  }

  async crearOrganismo(
    datos: CrearOrganismoDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    // VALIDACIONES
    const regionalExiste = await this.regionalServicio.buscarPorId(
      datos.idRegional
    )
    if (!regionalExiste) {
      throw new PreconditionFailedException(Messages.REGIONAL_NOT_FOUND)
    }

    // OPERACIONES
    const op = async (transaction: EntityManager) => {
      const datosOrganismo: CrearOrganismoDto = {
        idOrganismoPadre: datos.idOrganismoPadre,
        nombre: datos.nombre,
        sigla: datos.sigla,
        idRegional: datos.idRegional,
      }
      await this.validacionesCrearActualizarOrganismo(datos, transaction)
      const nuevoOrganismo = await this._crearOrganismo(
        datosOrganismo,
        usuarioAuditoria,
        transaction
      )

      if (datos.idOrganismoPadre) {
        const datosAsignacion: CrearOrganismoRegionalDto = {
          idOrganismo: nuevoOrganismo.id,
          idRegional: datos.idRegional || REGIONAL_CERO,
        }
        await this.asignarOrganismoRegional(
          datosAsignacion,
          usuarioAuditoria,
          transaction
        )
      }
      return nuevoOrganismo
    }

    return transaction
      ? await op(transaction)
      : await this.organismoRepositorio.runTransaction(op)
  }

  async buscarOrganismoPorId(idOrganismo: string, transaction?: EntityManager) {
    return await this.organismoRepositorio.buscarPorId(idOrganismo, transaction)
  }

  async asignarOrganismoRegional(
    datos: CrearOrganismoRegionalDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    return await this.organismoRegionalRepositorio.crear(
      datos,
      usuarioAuditoria,
      transaction
    )
  }

  async actualizarRegionalOrganismos(
    idRegional: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    return await this.organismoRegionalRepositorio.actualizarRegionalOrganismos(
      idRegional,
      usuarioAuditoria,
      transaction
    )
  }

  private async actualizarAsignacionOrganismoRegional(
    datos: CrearOrganismoRegionalDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const regionalExiste = await this.regionalServicio.buscarPorId(
      datos.idRegional
    )
    if (!regionalExiste) {
      throw new PreconditionFailedException(Messages.REGIONAL_NOT_FOUND)
    }

    // OPERACIONES
    const op = async (transaction: EntityManager) => {
      return await this.organismoRegionalRepositorio.actualizar(
        datos.idOrganismo,
        datos.idRegional,
        usuarioAuditoria,
        transaction
      )
    }

    return transaction
      ? await op(transaction)
      : await this.organismoRepositorio.runTransaction(op)
  }

  async actualizarDatos(
    idOrganismo: string,
    datos: ActualizarOrganismoDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    // VALIDACIONES
    if (datos.id === datos.idOrganismoPadre) {
      throw new PreconditionFailedException(
        'La unidad organizacional y el organismo padre no pueden ser iguales.'
      )
    }

    const organismoExiste = await this._buscarPorId(idOrganismo)
    if (!organismoExiste) {
      throw new PreconditionFailedException(Messages.ORGANISMO_NOT_FOUND)
    }

    // Validar que el padre sea distinto a alguno de sus dependientes

    let organismosConDependenciaCircular = 0
    if (datos.idOrganismoPadre) {
      organismosConDependenciaCircular =
        await this.organismoRepositorio.obtenerCantidadOrganismosConDependenciaCircularDesdeMpath(
          organismoExiste.mpath,
          datos.idOrganismoPadre
        )
    }

    if (organismosConDependenciaCircular > 0) {
      throw new PreconditionFailedException(
        Messages.ORGANISMO_ERROR_PADRE_TIENE_DEPENDENCIA_CIRCULAR
      )
    }

    //OPERACIONES
    const op = async (transaction: EntityManager) => {
      await this.validacionesCrearActualizarOrganismo(
        {
          nombre: datos.nombre,
          sigla: datos.sigla,
          idRegional: datos.idRegional || REGIONAL_CERO,
          idOrganismoPadre: datos.idOrganismoPadre,
        },
        transaction,
        idOrganismo
      )

      const seCambiaLaRegional =
        datos.idRegional &&
        organismoExiste.organismoRegional?.regional?.id !== datos.idRegional

      const seModificaElOrganismoPadre =
        datos.idOrganismoPadre &&
        datos.idOrganismoPadre !== organismoExiste.idOrganismoPadre

      const seModificaLaSigla = datos.sigla !== organismoExiste.sigla

      if (
        seCambiaLaRegional ||
        seModificaElOrganismoPadre ||
        seModificaLaSigla
      ) {
        // VERIFICA QUE NO TENGA CORRESPONDENCIA PENDIENTE
        await this.verificarCorrespondenciaPendienteEnOrganismo(
          idOrganismo,
          transaction
        )
      }

      if (
        organismoExiste.organismoRegional?.regional?.id !== datos.idRegional &&
        datos.idRegional
      ) {
        await this.actualizarAsignacionOrganismoRegional(
          {
            idOrganismo,
            idRegional: datos.idRegional,
          },
          usuarioAuditoria,
          transaction
        )
      }

      return this._actualizarOrganismo(
        idOrganismo,
        datos,
        usuarioAuditoria,
        transaction
      )
    }

    return transaction
      ? await op(transaction)
      : await this.organismoRepositorio.runTransaction(op)
  }

  async activar(
    idOrganismo: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    // OPERACIONES
    const op = async (transaction: EntityManager) => {
      const organismosPadres = await this.listarPadres(idOrganismo, transaction)
      const padreInactivo = organismosPadres
        .filter((organismo) => organismo.id !== idOrganismo)
        .find((item) => item.estado === OrganismoEstado.INACTIVO)

      if (padreInactivo) {
        throw new PreconditionFailedException(Messages.ORGANISMO_PADRE_INACTIVO)
      }

      return this._activar(idOrganismo, usuarioAuditoria, transaction)
    }

    return transaction
      ? await op(transaction)
      : await this.organismoRepositorio.runTransaction(op)
  }

  async inactivar(
    idOrganismo: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    // OPERACIONES
    const op = async (transaction: EntityManager) => {
      // validaciones
      await this._validarRequerimientosPreviosAntesDeInactivar(
        idOrganismo,
        transaction
      )

      // Inactivar organismo y sus dependencias
      const dependenciasOrganismo = await this.listarDependencias(
        idOrganismo,
        transaction
      )

      const contadorOrganismosActivos = dependenciasOrganismo.reduce(
        (contador, organismo) =>
          contador + (organismo.estado === OrganismoEstado.ACTIVO ? 1 : 0),
        -1
      )

      if (dependenciasOrganismo.length > 0) {
        for (const organismo of dependenciasOrganismo.filter(
          (item) => item.id !== idOrganismo
        )) {
          await this._inactivar(organismo.id, usuarioAuditoria, transaction)
        }
      }
      const result = await this._inactivar(
        idOrganismo,
        usuarioAuditoria,
        transaction
      )
      return { contadorOrganismosActivos, result }
    }

    return transaction
      ? await op(transaction)
      : await this.organismoRepositorio.runTransaction(op)
  }

  async listarOrganigrama(transaction?: EntityManager) {
    // OPERACIONES
    const op = async (transaction: EntityManager) => {
      const dataOrganigrama = await this._listarOrganigrama(transaction)

      const nuevasDependencias: nodoOrganigramaType[] = []

      for (const organismo of dataOrganigrama.dependencias.sort((a, b) => {
        return a.sigla.localeCompare(b.sigla)
      })) {
        const data = await this.darFormatoOrganismo(
          organismo as unknown as respuestaTreeOrganigramaType
        )
        nuevasDependencias.push(data)
      }

      return {
        id: dataOrganigrama.id,
        sigla: dataOrganigrama.sigla,
        nombre: dataOrganigrama.nombre,
        estado: dataOrganigrama.estado,
        tieneVentanilla: false,
        dependencias: nuevasDependencias,
        permisoAgregar: true,
        permisoEditar: false,
        permisoActualizarEstado: false,
      }
    }

    return transaction
      ? await op(transaction)
      : await this.organismoRepositorio.runTransaction(op)
  }

  async darFormatoOrganismo(dataOrganigrama: respuestaTreeOrganigramaType) {
    const nuevoObjeto: nodoOrganigramaType = {
      id: dataOrganigrama.id,
      sigla: dataOrganigrama.sigla,
      nombre: dataOrganigrama.nombre,
      estado: dataOrganigrama.estado,
      tieneVentanilla: false,
      dependencias: [],
      color: dataOrganigrama.organismoRegional?.regional?.color,
      permisoAgregar: true,
      permisoEditar: true,
      permisoActualizarEstado: true,
      padre: {
        id: dataOrganigrama.padre.id,
        sigla: dataOrganigrama.padre.sigla,
        nombre: dataOrganigrama.padre.nombre,
      },
      idRegional: dataOrganigrama.organismoRegional?.regional?.id,
      nombreRegional: dataOrganigrama.organismoRegional?.regional?.nombre,
      estadoRegional: dataOrganigrama.organismoRegional?.regional?.estado,
    }

    const ventanillasOrganismo =
      await this.ventanillaServicio.listarVentanillasPorOrganismo(
        dataOrganigrama.id
      )

    if (ventanillasOrganismo.length > 0) {
      nuevoObjeto.tieneVentanilla = true
    }

    if (
      dataOrganigrama.dependencias &&
      dataOrganigrama.dependencias.length > 0
    ) {
      for (const child of dataOrganigrama.dependencias.sort((a, b) =>
        a.nombre.localeCompare(b.nombre)
      )) {
        const nuevoChild = await this.darFormatoOrganismo(child) // Llamada recursiva para los hijos
        nuevoObjeto.dependencias?.push(nuevoChild)
      }
    }

    return nuevoObjeto
  }

  private async generarSiglaRaiz(
    idOrganismo: string,
    entidad: Entidad,
    transaction?: EntityManager
  ) {
    const entidadTipoRegional = entidad.tipoInstancia === TipoInstancia.REGIONAL
    const organismo = await this._buscarPorId(idOrganismo, transaction)
    if (!organismo || !organismo.organismoRegional || !organismo.padre) {
      return ''
    }
    const siglaRegional = organismo.organismoRegional.regional.sigla || ''
    const padres = await this._listarPadresTree(organismo, transaction)
    const concatenar = (organismo: Organismo): string => {
      if (organismo.padre.id === ENTIDAD_CERO) {
        return entidadTipoRegional
          ? `${entidad.sigla}${SEPARADOR_CITES}${siglaRegional}${SEPARADOR_CITES}${organismo.sigla}`
          : organismo.sigla
      }
      return organismo.padre
        ? concatenar(organismo.padre) + SEPARADOR_CITES + organismo.sigla
        : organismo.sigla
    }
    return concatenar(padres)
  }

  private async validacionesCrearActualizarOrganismo(
    datos: ValidacionesCrearActualizarOrganismoDto,
    transaction: EntityManager,
    idOrganismo?: string
  ) {
    const { nombre, sigla } = datos

    const organismoInicial = await this._buscarOrganismoInicial(transaction)

    if (organismoInicial && datos.idOrganismoPadre === null) {
      throw new PreconditionFailedException(
        Messages.ORGANISMO_INICIAL_ALREADY_EXISTS
      )
    }

    const nombreExiste = await this._buscarPorNombre(
      nombre,
      idOrganismo,
      datos.idRegional,
      transaction
    )

    if (
      nombreExiste &&
      nombreExiste.organismoRegional.idRegional === datos.idRegional
    ) {
      throw new PreconditionFailedException(
        Messages.NAME_ALREADY_EXISTS_ORGANISMO
      )
    }

    const siglaExiste = await this._buscarPorSigla(
      sigla,
      idOrganismo,
      datos.idRegional,
      transaction
    )
    if (
      siglaExiste &&
      siglaExiste.organismoRegional.idRegional === datos.idRegional
    ) {
      throw new PreconditionFailedException(
        Messages.SIGLA_ALREADY_EXISTS_ORGANISMO
      )
    }
  }

  async _listarOrganigramaCargosUsuarios(transaction?: EntityManager) {
    const organismoInicial =
      await this.organismoRepositorio.buscarOrganismoInicial()

    if (!organismoInicial) {
      throw new PreconditionFailedException(Messages.ORGANISMO_NOT_FOUND)
    }

    return await this.organismoRepositorio.listarOrganigramaCargosUsuarios(
      organismoInicial,
      transaction
    )
  }

  private async _buscarPorNombre(
    nombre: string,
    idOrganismo?: string,
    idRegional?: string,
    transaction?: EntityManager
  ) {
    return await this.organismoRepositorio.buscarPorNombre(
      nombre,
      idOrganismo,
      idRegional,
      transaction
    )
  }

  private async _buscarPorSigla(
    sigla: string,
    idOrganismo?: string,
    idRegional?: string,
    transaction?: EntityManager
  ) {
    return await this.organismoRepositorio.buscarPorSigla(
      sigla,
      idOrganismo,
      idRegional,
      transaction
    )
  }

  async _buscarOrganismoInicial(transaction?: EntityManager) {
    return await this.organismoRepositorio.buscarOrganismoInicial(transaction)
  }

  async _listarPadresTree(organismo: Organismo, transaction?: EntityManager) {
    return await this.organismoRepositorio.listarPadresTree(
      organismo,
      transaction
    )
  }

  async _buscarPorId(idOrganismo: string, transaction?: EntityManager) {
    return await this.organismoRepositorio.buscarPorId(idOrganismo, transaction)
  }

  private async _listar(paginacionQueryDto: FiltrosListarOrganismosDto) {
    return await this.organismoRepositorio.listar(paginacionQueryDto)
  }

  private async _actualizarOrganismo(
    idOrganismo: string,
    datos: ActualizarOrganismoDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    // VALIDACIONES
    const organismoExiste = await this.organismoRepositorio.buscarPorId(
      idOrganismo,
      transaction
    )

    if (!organismoExiste) {
      throw new PreconditionFailedException(Messages.ORGANISMO_NOT_FOUND)
    }

    // OPERACIONES
    const op = async (transaction: EntityManager) => {
      if (
        datos.idOrganismoPadre &&
        datos.idOrganismoPadre !== organismoExiste.idOrganismoPadre
      ) {
        const organismoPadre = await this.organismoRepositorio.buscarPorId(
          datos.idOrganismoPadre,
          transaction
        )
        if (!organismoPadre) {
          throw new PreconditionFailedException(Messages.ORGANISMO_NOT_FOUND)
        }

        // Actualiza el mpath
        datos.idOrganismoPadre = organismoPadre.id
        datos.mpath = `${organismoPadre.mpath}${organismoExiste.id}.`

        await this.actualizarMPathDeDescendientes(
          organismoExiste,
          datos.mpath,
          usuarioAuditoria,
          transaction
        )
      }

      return await this.organismoRepositorio.actualizar(
        idOrganismo,
        usuarioAuditoria,
        datos,
        transaction
      )
    }

    return transaction
      ? await op(transaction)
      : await this.organismoRepositorio.runTransaction(op)
  }

  private async actualizarMPathDeDescendientes(
    organismoInicial: Organismo,
    nuevoMPath: string,
    usuarioAuditoria: string,
    transaction: EntityManager
  ): Promise<void> {
    const descendientes = await this.organismoRepositorio.listarDependientes(
      organismoInicial,
      transaction
    )

    if (descendientes.length > 0) {
      for (const descendiente of descendientes.filter(
        (organismo) => organismo.id !== organismoInicial.id
      )) {
        const particionMpath = descendiente.mpath.split(organismoInicial.mpath)
        if (!particionMpath[1]) {
          throw new Error('Error al obtener la ruta de los dependientes(arbol)')
        }
        const nuevoSubMPath = `${nuevoMPath}${particionMpath[1]}`
        descendiente.mpath = nuevoSubMPath
        await this.organismoRepositorio.actualizar(
          descendiente.id,
          usuarioAuditoria,
          {
            ...descendiente,
            mpath: nuevoSubMPath,
          },
          transaction
        )
      }
    }
  }

  async _crearOrganismo(
    datos: {
      idOrganismoPadre: string | null
      nombre: string
      sigla: string
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    /// VALIDACIONES
    if (datos.idOrganismoPadre) {
      const organismoPadre = await this.organismoRepositorio.buscarPorId(
        datos.idOrganismoPadre
      )
      if (!organismoPadre) {
        throw new PreconditionFailedException(Messages.ORGANISMO_NOT_FOUND)
      }
    }
    /// OPERACIONES
    return await this.organismoRepositorio.crear(
      {
        idOrganismoPadre: datos.idOrganismoPadre,
        nombre: datos.nombre,
        sigla: datos.sigla,
      },
      usuarioAuditoria,
      transaction
    )
  }

  async listarPadres(idOrganismo: string, transaction: EntityManager) {
    const organismo = await this.organismoRepositorio.buscarPorId(
      idOrganismo,
      transaction
    )
    if (!organismo) {
      throw new PreconditionFailedException(Messages.ORGANISMO_NOT_FOUND)
    }
    return await this.organismoRepositorio.listarPadres(organismo, transaction)
  }

  private async _activar(
    id: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    // VALIDACIONES
    const organismo = await this.organismoRepositorio.buscarPorId(id)
    if (!organismo) {
      throw new PreconditionFailedException(Messages.ORGANISMO_NOT_FOUND)
    }
    if (organismo.estado === Status.ACTIVE) {
      throw new PreconditionFailedException(Messages.ORGANISMO_ALREADY_ACTIVE)
    }

    // OPERACIONES
    const op = async (transaction: EntityManager) => {
      return await this.organismoRepositorio.actualizarEstado(
        id,
        usuarioAuditoria,
        Status.ACTIVE,
        transaction
      )
    }

    return transaction
      ? await op(transaction)
      : await this.organismoRepositorio.runTransaction(op)
  }

  async listarDependencias(
    idOrganismoInicial: string,
    transaction?: EntityManager
  ) {
    const organismoInicial = await this.organismoRepositorio.buscarPorId(
      idOrganismoInicial,
      transaction
    )

    if (!organismoInicial) {
      throw new PreconditionFailedException(Messages.ORGANISMO_NOT_FOUND)
    }

    return await this.organismoRepositorio.listarDependientes(
      organismoInicial,
      transaction
    )
  }

  private async _inactivar(
    idOrganismo: string,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const organismo = await this.organismoRepositorio.buscarPorId(idOrganismo)
    if (!organismo) {
      throw new PreconditionFailedException(Messages.ORGANISMO_NOT_FOUND)
    }

    // VERIFICA QUE NO TENGA CORRESPONDENCIA PENDIENTE
    await this.verificarCorrespondenciaPendienteEnOrganismo(
      idOrganismo,
      transaction
    )

    return await this.organismoRepositorio.actualizarEstado(
      idOrganismo,
      usuarioAuditoria,
      Status.INACTIVE,
      transaction
    )
  }

  // Validacioes previas antes de proceder con la inactivación
  private async _validarRequerimientosPreviosAntesDeInactivar(
    idOrganismo: string,
    transaction: EntityManager
  ) {
    // VERIFICA QUE EL ORGANISMO EXISTA
    const organismo = await this.organismoRepositorio.buscarPorId(
      idOrganismo,
      transaction
    )
    if (!organismo) {
      throw new PreconditionFailedException(Messages.ORGANISMO_NOT_FOUND)
    }

    // VERIFICA QUE NO SEA EL ORGANISMO PADRE
    const organismoPadre = await this._buscarOrganismoInicial()

    if (organismoPadre && organismo.id === organismoPadre.id) {
      throw new PreconditionFailedException(
        Messages.ORGANISMO_ERROR_INACTIVAR_PADRE
      )
    }
  }

  private async _listarOrganigrama(transaction?: EntityManager) {
    const organismoInicial =
      await this.organismoRepositorio.buscarOrganismoInicial()

    if (!organismoInicial) {
      throw new PreconditionFailedException(Messages.ORGANISMO_NOT_FOUND)
    }

    return await this.organismoRepositorio.listarOrganigrama(
      organismoInicial,
      transaction
    )
  }

  private async verificarCorrespondenciaPendienteEnOrganismo(
    idOrganismo: string,
    transaction: EntityManager
  ) {
    const hojasRutaPendientes =
      await this.hojaRutaRepositorio.obtenerTotalHojasRuta(
        [
          OrigenHojaRuta.EXTERNO_DIGITAL,
          OrigenHojaRuta.INTERNO,
          OrigenHojaRuta.EXTERNO_FISICO,
        ],
        ESTADOS_HOJAS_RUTA_PENDIENTES,
        undefined,
        idOrganismo,
        transaction
      )

    if (hojasRutaPendientes > 0) {
      throw new PreconditionFailedException(
        'No es posible actualizar el organismo debido a que existen hojas de ruta pendientes.'
      )
    }

    const documentosPendientes =
      await this.documentoRepositorio.obtenerTotalDocumentos(
        ESTADOS_DOCUMENTOS_PENDIENTES_CAMBIO_ENTIDAD,
        idOrganismo
      )

    if (documentosPendientes > 0) {
      throw new PreconditionFailedException(
        'No es posible actualizar la entidad debido a que existen documentos pendientes.'
      )
    }
  }
}
