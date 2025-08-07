import { Inject, Injectable, PreconditionFailedException } from '@nestjs/common'
import { BaseService } from '../../../../common/base'
import {
  CrearPermisoDerivacionDto,
  FiltroListaGruposDerivacionDto,
} from '../dto'
import { Organismo } from '../../organismos/entity'
import { Cargo } from '../../cargos/entity'
import { EntityManager } from 'typeorm'
import { PermisoDerivacionRepository } from '../repository'
import {
  TipoPermisosDerivacionEnum,
  TipoPermisosDerivacionEnumValue,
  TODOS_DEPENDENCIAS,
} from '../constant'
import { CrearActualizarPermisoDerivacionDto } from '../dto/crear-permiso-derivacion.dto'
import {
  CargoType,
  nodoOrganigramaCargoType,
} from '../../organismos/dto/nodo-organigrama-cargo.dto'
import {
  Status,
  USUARIO_SISTEMA,
  VENTANILLA_DIGITAL,
} from '../../../../common/constants'
import { FiltrosListarArbolPermisosDerivacionDto } from '../dto/filtro-listar-arbol-permisos-derivacion.dto'
import { OrganismoRepository } from '../../organismos/repository'
import { Messages } from '../../../../common/constants/response-messages'
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity'
import { RegionalRepository } from '../../regionales/repository'
import { EntidadRepository } from '../../entidades/repository'
import { TipoInstancia } from '../../entidades/constant'
import { ParamTipoAsignacionCargo } from '../../../../common/constants/parametro.enum'
import { PermisosInicialesVentanillaFisicaService } from './permisos-iniciales-ventanilla-fisica.service'
import { OrganismoService } from '../../organismos/service'
import { CargoService } from '../../cargos/service'
import { GestorCorrespondenciaService } from '../../gestores-correspondencia/service'
import { VentanillaService } from '../../ventanillas/service'
import { UtilService } from '../../../../common/lib/util.service'

export type cargosPorRegional = {
  [idRegional: string]: QueryDeepPartialEntity<Cargo>[]
}

@Injectable()
export class PermisoDerivacionService extends BaseService {
  constructor(
    private permisoDerivacionRepositorio: PermisoDerivacionRepository,
    private organismoServicio: OrganismoService,
    private cargoServicio: CargoService,
    private ventanillaServicio: VentanillaService,
    private gestorCorrespondenciaServicio: GestorCorrespondenciaService,
    private entidadRepository: EntidadRepository,
    private organismoRepository: OrganismoRepository,
    private regionalRepository: RegionalRepository,
    @Inject(PermisosInicialesVentanillaFisicaService)
    private adminPermisosInicialesVentanillaFisicaService: PermisosInicialesVentanillaFisicaService
  ) {
    super()
  }

  async listarArbolObjetosConPermisosDerivacion(
    filtrosListarArbolPermisosDerivacionDto: FiltrosListarArbolPermisosDerivacionDto
  ) {
    // OPERACIONES
    // Obtener el tipo de organización(NACIONAL/REGIONAL)
    const entidad = await this.entidadRepository.buscarEntidad()

    if (!entidad?.tipoInstancia) {
      throw new PreconditionFailedException(Messages.ENTIDAD_NOT_FOUND)
    }

    // Obtener todos los organismos, cargos y los usuarios asignados a esos cargos
    const dataOrganigrama =
      await this.organismoServicio._listarOrganigramaCargosUsuarios()

    // Obtener todos los permisos de derivación asignados al origen
    let { idOrigen } = filtrosListarArbolPermisosDerivacionDto
    const { tipoOrigen } = filtrosListarArbolPermisosDerivacionDto

    // Para ventanilla digital, setear con el id de ventanilla digital(que es único)
    if (tipoOrigen === TipoPermisosDerivacionEnum.VENTANILLA_DIGITAL) {
      idOrigen = VENTANILLA_DIGITAL
    }

    const permisosExistentes =
      await this.permisoDerivacionRepositorio.listarPermisosPorOrigen(
        idOrigen,
        tipoOrigen
      )

    // Armar el arbol(JSON) de organismos(organigrama) con sus cargos y usuarios
    const arbolObjetosPermisosDerivacion =
      await this.obtenerArbolDeOrganigramaCargosUsuarios(
        idOrigen,
        tipoOrigen,
        dataOrganigrama,
        permisosExistentes,
        entidad.tipoInstancia as TipoInstancia
      )

    // Adicionar el subarbol de ventanillas
    const arbolVentanillas = await this.adicionarArbolventanillas(
      idOrigen,
      tipoOrigen,
      entidad.tipoInstancia as TipoInstancia
    )

    if (
      arbolVentanillas &&
      arbolVentanillas.children &&
      arbolVentanillas.children.length > 0
    ) {
      arbolObjetosPermisosDerivacion.children?.push(arbolVentanillas)
    }

    // Adicionar el subarbol de gestores de correspondencia
    const arbolGestoresCorrespondencia =
      await this.adicionarArbolGestoresCorrespondencia(
        idOrigen,
        tipoOrigen,
        entidad.tipoInstancia as TipoInstancia
      )

    if (
      arbolGestoresCorrespondencia &&
      arbolGestoresCorrespondencia.children &&
      arbolGestoresCorrespondencia.children.length > 0
    ) {
      arbolObjetosPermisosDerivacion.children?.push(
        arbolGestoresCorrespondencia
      )
    }

    return arbolObjetosPermisosDerivacion
  }

  private buscarObjeto(
    arrayObjetos,
    idDestino: string,
    tipoDestino: string
  ): boolean {
    for (let i = 0; i < arrayObjetos.length; i++) {
      const objeto = arrayObjetos[i]
      const id = idDestino.split('-')[0] // 1-U, 3-C, 45-V...
      if (objeto.idDestino === id && objeto.tipoDestino === tipoDestino) {
        return true
      }
    }
    return false
  }

  async obtenerArbolDeOrganigramaCargosUsuarios(
    idOrigen: string,
    tipoOrigen: string,
    dataOrganigrama,
    permisosExistentes,
    tipoInstancia: TipoInstancia
  ) {
    // Determinar el tipo de Nodo
    const tipo = dataOrganigrama.tipo
      ? dataOrganigrama.tipo
      : TipoPermisosDerivacionEnum.UNIDAD
    // Determinar si el nodo debe estar "checked"
    const checked = dataOrganigrama.checked
      ? dataOrganigrama.checked
      : this.buscarObjeto(permisosExistentes, dataOrganigrama.id, tipo)

    const nodo: nodoOrganigramaCargoType = {
      value: dataOrganigrama.id,
      tipo,
      label: dataOrganigrama.nombre,
      children: [],
      checked,
      expanded: true,
      color: dataOrganigrama.color,
      datoAdicional: dataOrganigrama.datoAdicional?.join(','),
      className: dataOrganigrama.className,
    }
    if (
      dataOrganigrama.dependencias &&
      dataOrganigrama.dependencias.length > 0
    ) {
      for (const child of dataOrganigrama.dependencias) {
        const infoRegional =
          child.viewOrganismoRegional && child.viewOrganismoRegional.length > 0
            ? child.viewOrganismoRegional[0]
            : null
        child.color = dataOrganigrama.color || infoRegional?.colorRegional || ''
        child.checked = checked
        if (child.cargos && child.cargos.length > 0) {
          child.cargos.map((item) => {
            const cargo: CargoType = {
              id: `${item.id}-${TipoPermisosDerivacionEnumValue.CARGOS}`,
              tipo: TipoPermisosDerivacionEnum.CARGO,
              nombre: item.nombre,
              checked: checked,
              expanded: true,
              color: child.color,
              datoAdicional: [],
              className: `cargo-${item.id} regional-${item.id}-${TipoPermisosDerivacionEnumValue.CARGOS}`,
            }
            // Obtener nombres de las personas en el cargo
            item.viewUsuarioCargo.map((itemFuncionario) => {
              const nombreCargoAsignado = UtilService.armarNombreCargoAsignado({
                tituloCargo: itemFuncionario.nombreCompleto,
                esInterino:
                  itemFuncionario.paramTipoAsignacion ===
                  ParamTipoAsignacionCargo.INTERINO,
              })
              cargo.datoAdicional.push(nombreCargoAsignado)
            })

            //Verificar si el cargo este activo y no sea el mismo que el que selecciono
            if (item.estado === Status.ACTIVE) {
              //preguntamos si el filtro es de tipo CARGO
              if (tipoOrigen === TipoPermisosDerivacionEnum.CARGO) {
                //si cumple verificamos que no muestre su mismo cargo
                if (
                  cargo.id !==
                  `${idOrigen}-${TipoPermisosDerivacionEnumValue.CARGOS}`
                ) {
                  child.dependencias?.push(cargo)
                }
              } else {
                child.dependencias?.push(cargo)
              }
            }
          })
        }
        const etiquetaSigla =
          tipoInstancia === TipoInstancia.REGIONAL &&
          infoRegional?.siglaRegional
            ? infoRegional.siglaRegional + ' - '
            : ''
        child.nombre = `${etiquetaSigla}${child.nombre}`

        if (child.sigla) {
          child.id = `${child.id}-${TipoPermisosDerivacionEnumValue.UNIDADES}`
          child.className = `regional-${child.id}`
        }

        const nuevoChild = await this.obtenerArbolDeOrganigramaCargosUsuarios(
          idOrigen,
          tipoOrigen,
          child,
          permisosExistentes,
          tipoInstancia
        ) // Llamada recursiva para los hijos

        if (child.estado === Status.ACTIVE || child.estado === undefined) {
          nodo.children?.push(nuevoChild)
        }
      }
    }
    return nodo
  }

  private async adicionarArbolventanillas(
    idOrigen: string,
    tipoOrigen: TipoPermisosDerivacionEnum,
    tipoInstancia: TipoInstancia
  ) {
    const ventanillasActivas =
      await this.permisoDerivacionRepositorio.listarVentanillasConPermisos(
        idOrigen,
        tipoOrigen,
        false
      )

    const arbolVentanillas: nodoOrganigramaCargoType = {
      value: TipoPermisosDerivacionEnumValue.TODAS_VENTANILLAS,
      tipo: TipoPermisosDerivacionEnum.VENTANILLA,
      label: 'Ventanillas',
      children: [],
      checked: false,
      expanded: true,
      color: '',
      datoAdicional: '',
    }
    if (ventanillasActivas?.length > 0) {
      ventanillasActivas.map((item) => {
        const nombreVentanilla = `${
          tipoInstancia === TipoInstancia.REGIONAL && item?.siglaRegional
            ? item.siglaRegional + ' - '
            : ''
        }${item.nombreVentanilla}`

        arbolVentanillas.children?.push({
          value: `${item.idVentanilla}-${TipoPermisosDerivacionEnumValue.VENTANILLA}`,
          tipo: TipoPermisosDerivacionEnum.VENTANILLA,
          label: nombreVentanilla,
          children: [],
          color: item.colorRegional,
          checked: !!item.idPermisoDerivacion,
          expanded: true,
          datoAdicional: item.direccionVentanilla,
          className: `ventanilla-${item.idVentanilla} regional-${item.idVentanilla}-${TipoPermisosDerivacionEnumValue.VENTANILLA}`,
        })
      })
      return arbolVentanillas
    }
  }

  private async adicionarArbolGestoresCorrespondencia(
    idOrigen: string,
    tipoOrigen: TipoPermisosDerivacionEnum,
    tipoInstancia: TipoInstancia
  ) {
    const gestoresActivos =
      await this.permisoDerivacionRepositorio.listarGestoresCorrespondenciaConPermisos(
        idOrigen,
        tipoOrigen
      )

    const arbolGestores: nodoOrganigramaCargoType = {
      value: TipoPermisosDerivacionEnumValue.TODOS_GESTORES_CORRESPONDENCIA,
      tipo: TipoPermisosDerivacionEnum.GESTOR_CORRESPONDENCIA,
      label: 'Gestores de correspondencia',
      children: [],
      checked: false,
      expanded: true,
      color: '',
      datoAdicional: '',
    }
    if (gestoresActivos?.length > 0) {
      gestoresActivos.map((item) => {
        const nombreGestorCorrespondencia = `${
          tipoInstancia === TipoInstancia.REGIONAL && item?.siglaRegional
            ? item.siglaRegional + ' - '
            : ''
        }${item.nombreGestorCorrespondencia}`

        arbolGestores.children?.push({
          value: `${item.idGestorCorrespondencia}-${TipoPermisosDerivacionEnumValue.GESTOR_CORRESPONDENCIA}`,
          tipo: TipoPermisosDerivacionEnum.GESTOR_CORRESPONDENCIA,
          label: nombreGestorCorrespondencia,
          children: [],
          color: item.colorRegional,
          checked: !!item.idPermisoDerivacion,
          expanded: true,
          datoAdicional: '',
          className: `gestor-${item.idGestorCorrespondencia} regional-${item.idGestorCorrespondencia}-${TipoPermisosDerivacionEnumValue.GESTOR_CORRESPONDENCIA}`,
        })
      })
      return arbolGestores
    }
  }

  async incializarPermisosDerivacion(transaction?: EntityManager) {
    // VALIDACIONES
    const entidad = await this.entidadRepository.buscarEntidad()

    if (!entidad?.tipoInstancia) {
      throw new PreconditionFailedException(Messages.ENTIDAD_NOT_FOUND)
    }

    // Obtener organismo inicial(raíz)
    const organismoInicial =
      await this.organismoRepository.buscarOrganismoInicial()

    if (!organismoInicial) {
      throw new PreconditionFailedException(Messages.ORGANISMO_NOT_FOUND)
    }

    const op = async (transaction: EntityManager) => {
      // OPERACIONES
      await this.inicializarPermisosDerivacionPorDefectoNivelOrganismos(
        organismoInicial,
        entidad?.tipoInstancia as TipoInstancia,
        transaction
      )

      await this.inicializarPermisosPorDefectoParaJefesRegionales(
        organismoInicial.id,
        transaction
      )
    }

    return transaction
      ? await op(transaction)
      : await this.permisoDerivacionRepositorio.runTransaction(op)
  }

  private async inicializarPermisosDerivacionPorDefectoNivelOrganismos(
    organismoInicial: Organismo,
    tipoInstancia: TipoInstancia,
    transaction: EntityManager
  ) {
    this.logger.debug('TipoInstancia', tipoInstancia)
    // Obtener todos los organismos de la entidad(Card)
    const organismos = await this.organismoRepository.listarDesdeUnNodoMpath(
      organismoInicial.mpath,
      transaction
    )
    // Variable para guardar los cargos jerárquicos(jefes) por regional
    const cargosJeraquicosPorRegional: cargosPorRegional = {}

    // Obtener todas las regionales activas
    const regionales =
      await this.regionalRepository.listarDatosGenerales(transaction)

    const permisos: CrearActualizarPermisoDerivacionDto[] = []

    for (const regional of regionales) {
      // Cargar los cargos jerárquicos(jefe, responsable, etc)
      cargosJeraquicosPorRegional[regional.id] =
        await this.cargoServicio.obtenerCargosJerarquicosTodosLosNiveles(
          regional.id,
          transaction
        )
      // Por cada cargo jerárquico, establecer permisos a sus dependientes( JEFE[CARGO] -> dependientes[UNIDADES])
      for (const cargoJerarquico of cargosJeraquicosPorRegional[regional.id]) {
        const existePermiso =
          await this.permisoDerivacionRepositorio.buscarPermiso(
            cargoJerarquico.id as string,
            TipoPermisosDerivacionEnum.CARGO,
            cargoJerarquico.idOrganismo as string,
            TipoPermisosDerivacionEnum.UNIDAD,
            transaction
          )
        if (!existePermiso) {
          permisos.push({
            origenId: cargoJerarquico.id as string,
            origenTipo: TipoPermisosDerivacionEnum.CARGO,
            destinoId: cargoJerarquico.idOrganismo as string,
            destinoTipo: TipoPermisosDerivacionEnum.UNIDAD,
          })
        }
      }
    }

    if (permisos.length > 0) {
      await this.permisoDerivacionRepositorio.crearMultiplesPermisos(
        permisos,
        USUARIO_SISTEMA,
        transaction
      )
    }

    for (const organismo of organismos) {
      await this.inicializarPermisosPorDefectoCargoToCargo(
        organismo,
        cargosJeraquicosPorRegional[organismo.idRegional] || [],
        transaction
      )
    }
    // ventanillas
    await this.adminPermisosInicialesVentanillaFisicaService.inicializar(
      organismoInicial.id,
      regionales,
      cargosJeraquicosPorRegional,
      transaction
    )
  }

  // Dar permisos a todos los que están ahi - Miembros de los Organismos
  private async inicializarPermisosPorDefectoCargoToCargo(
    organismo: Organismo,
    cargosJeraquicosPorRegional: QueryDeepPartialEntity<Cargo>[],
    transaction: EntityManager
  ) {
    const permisos: CrearActualizarPermisoDerivacionDto[] = []

    // Obtener todos los cargos del organismo(Solo de tipo Servidor, excluir a los demás cargos jerárquicos)
    const cargos = await this.cargoServicio.obtenerCargosPorOrganismo(
      organismo.id,
      true,
      transaction
    )
    // Emparejar la comunicación entre los cargos del organismo(cargo <-> cargo)
    for (const cargoOrigin of cargos) {
      for (const cargoDestino of cargos) {
        // Excluir la comunicación entre sí mismo
        if (cargoOrigin.id !== cargoDestino.id) {
          const existePermiso =
            await this.permisoDerivacionRepositorio.buscarPermiso(
              cargoOrigin.id,
              TipoPermisosDerivacionEnum.CARGO,
              cargoDestino.id,
              TipoPermisosDerivacionEnum.CARGO,
              transaction
            )
          if (!existePermiso) {
            permisos.push({
              origenId: cargoOrigin.id,
              origenTipo: TipoPermisosDerivacionEnum.CARGO,
              destinoId: cargoDestino.id,
              destinoTipo: TipoPermisosDerivacionEnum.CARGO,
            })
          }
        }
      }
      // Asociar con los cargos jerárquicos
      for (const cargoJerarquico of cargosJeraquicosPorRegional) {
        if (cargoJerarquico.id) {
          const existePermiso =
            await this.permisoDerivacionRepositorio.buscarPermiso(
              cargoOrigin.id,
              TipoPermisosDerivacionEnum.CARGO,
              cargoJerarquico.id as string,
              TipoPermisosDerivacionEnum.CARGO,
              transaction
            )
          if (!existePermiso) {
            permisos.push({
              origenId: cargoOrigin.id,
              origenTipo: TipoPermisosDerivacionEnum.CARGO,
              destinoId: cargoJerarquico.id as string,
              destinoTipo: TipoPermisosDerivacionEnum.CARGO,
            })
          }
        }
      }
    }
    if (permisos.length > 0) {
      await this.permisoDerivacionRepositorio.crearMultiplesPermisos(
        permisos,
        USUARIO_SISTEMA,
        transaction
      )
    }
  }

  /**
   * Establece los permisos por defecto para que los jefes de las regionales se comuniquen entre si
   * @param idOrganismoInicial
   * @param transaction
   */
  private async inicializarPermisosPorDefectoParaJefesRegionales(
    idOrganismoInicial: string,
    transaction: EntityManager
  ) {
    const permisos: CrearActualizarPermisoDerivacionDto[] = []

    // Obtener todos los cargos jerárquicos de primer nivel de todas las regionales
    const cargos =
      await this.cargoServicio.obtenerCargosJerarquicosSoloDePrimerNivel(
        idOrganismoInicial,
        transaction
      )
    // Emparejar
    for (const cargoOrigin of cargos) {
      for (const cargoDestino of cargos) {
        // Excluir la comunicación entre sí mismo
        if (cargoOrigin.id !== cargoDestino.id) {
          const existePermiso =
            await this.permisoDerivacionRepositorio.buscarPermiso(
              cargoOrigin.id,
              TipoPermisosDerivacionEnum.CARGO,
              cargoDestino.id,
              TipoPermisosDerivacionEnum.CARGO,
              transaction
            )
          if (!existePermiso) {
            permisos.push({
              origenId: cargoOrigin.id,
              origenTipo: TipoPermisosDerivacionEnum.CARGO,
              destinoId: cargoDestino.id,
              destinoTipo: TipoPermisosDerivacionEnum.CARGO,
            })
          }
        }
      }
    }
    if (permisos.length > 0) {
      await this.permisoDerivacionRepositorio.crearMultiplesPermisos(
        permisos,
        USUARIO_SISTEMA,
        transaction
      )
    }
  }

  async crearPermisoDerivacion(
    datos: CrearPermisoDerivacionDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    // VALIDACIONES
    const { origenTipo, origenId } = datos
    let { destino } = datos

    // Caso cuando selecciona la raíz - Obtener organismo inicial(raíz)
    const organismoInicial =
      await this.organismoRepository.buscarOrganismoInicial()
    if (!organismoInicial) {
      throw new PreconditionFailedException(
        `El orgnanismo inicial(raiz) no existe`
      )
    }

    // Verificar selección del organismo inicial(raÍz) como destino
    if (
      destino &&
      destino?.length === 1 &&
      destino[0] === organismoInicial.id
    ) {
      destino = await this.obtenerPermisosParaOrganismoInicial(
        organismoInicial.id
      )
    }

    // verificamos que exista el origen
    let origen: any
    switch (origenTipo) {
      case TipoPermisosDerivacionEnum.UNIDAD:
        origen = await this.organismoServicio._buscarPorId(origenId)
        break

      case TipoPermisosDerivacionEnum.CARGO:
        origen = await this.cargoServicio.buscarPorId(origenId)
        break

      case TipoPermisosDerivacionEnum.VENTANILLA:
        origen = await this.ventanillaServicio.buscarPorId(origenId)
        break

      case TipoPermisosDerivacionEnum.GESTOR_CORRESPONDENCIA:
        origen = await this.gestorCorrespondenciaServicio.buscarPorId(origenId)
        break

      case TipoPermisosDerivacionEnum.VENTANILLA_DIGITAL:
        origen = await this.ventanillaServicio.buscarPorId(VENTANILLA_DIGITAL)
        break

      default:
        throw new PreconditionFailedException('Tipo de permiso no reconocido')
    }
    if (!origen) {
      throw new PreconditionFailedException(
        `El origen de tipo ${origenTipo} no se encontró o no contiene un estado valido`
      )
    }

    // verificamos que exista el destino
    if (!destino || destino.length === 0) {
      for (const item of destino) {
        let destinoResult: any

        const destinoId = item.split('-')[0]
        const destinoTipo = this.asignarEnumPermisos(
          item.split('-')[1] as TipoPermisosDerivacionEnumValue
        )

        if (!destinoId || !destinoTipo) {
          throw new PreconditionFailedException(
            `El destino para asignar el permiso no se encontró o no contiene un estado valido`
          )
        }

        switch (destinoTipo) {
          case TipoPermisosDerivacionEnum.UNIDAD:
            destinoResult = await this.organismoServicio._buscarPorId(destinoId)
            break

          case TipoPermisosDerivacionEnum.CARGO:
            destinoResult = await this.cargoServicio.buscarPorId(destinoId)
            break

          case TipoPermisosDerivacionEnum.VENTANILLA:
            destinoResult = await this.ventanillaServicio.buscarPorId(destinoId)
            break

          case TipoPermisosDerivacionEnum.GESTOR_CORRESPONDENCIA:
            destinoResult =
              await this.gestorCorrespondenciaServicio.buscarPorId(destinoId)
            break

          default:
            throw new PreconditionFailedException(
              'Tipo de permiso no reconocido'
            )
        }
        if (!destinoResult) {
          throw new PreconditionFailedException(
            `El destino para asignar el permiso no se encontró o no contiene un estado valido`
          )
        }
      }
    }

    const { eliminar, nuevos } = await this.verificarPermisos(
      datos.origenId,
      datos.origenTipo,
      destino
    )

    // OPERACIONES
    const op = async (transaction: EntityManager) => {
      if (!(eliminar.length === 0)) {
        await this.permisoDerivacionRepositorio.eliminarPermisos(
          eliminar,
          transaction
        )
      }

      if (nuevos.length > 0) {
        for (const item of nuevos) {
          const destinoId = item.split('-')[0]
          const destinoTipo = this.asignarEnumPermisos(
            item.split('-')[1] as TipoPermisosDerivacionEnumValue
          )

          if (
            (destinoTipo === TipoPermisosDerivacionEnum.VENTANILLA ||
              destinoTipo ===
                TipoPermisosDerivacionEnum.GESTOR_CORRESPONDENCIA) &&
            destinoId === TODOS_DEPENDENCIAS
          ) {
            const tipoDestino =
              destinoTipo === TipoPermisosDerivacionEnum.VENTANILLA
                ? TipoPermisosDerivacionEnum.VENTANILLA
                : TipoPermisosDerivacionEnum.GESTOR_CORRESPONDENCIA
            await this.asignarPermisoTodasDependencias(
              origenId,
              origenTipo,
              tipoDestino,
              usuarioAuditoria,
              transaction
            )
            continue
          }

          const datosGuardar: CrearActualizarPermisoDerivacionDto = {
            origenId,
            origenTipo,
            destinoId,
            destinoTipo: destinoTipo as TipoPermisosDerivacionEnum,
          }

          await this.registrarPermiso(
            datosGuardar,
            usuarioAuditoria,
            transaction
          )
        }
      }
      return origenId
    }

    return transaction
      ? await op(transaction)
      : await this.regionalRepository.runTransaction(op)
  }

  async listarGrupos(
    tipo: TipoPermisosDerivacionEnum,
    paginacionQueryDto: FiltroListaGruposDerivacionDto
  ) {
    let respuesta: [any[], number]
    switch (tipo) {
      case TipoPermisosDerivacionEnum.UNIDAD:
        respuesta = await this.organismoServicio.listar(paginacionQueryDto)
        return respuesta

      case TipoPermisosDerivacionEnum.CARGO: {
        const respuestaCargos =
          await this.cargoServicio.listarCargosConSinUsuariosAsignados(
            paginacionQueryDto.filtro,
            paginacionQueryDto.idRegional
          )
        const resultado: [any[], number] = [
          respuestaCargos,
          respuestaCargos.length,
        ]
        return resultado
      }
      case TipoPermisosDerivacionEnum.VENTANILLA:
        respuesta = await this.ventanillaServicio.listar(paginacionQueryDto)
        return respuesta

      case TipoPermisosDerivacionEnum.GESTOR_CORRESPONDENCIA:
        respuesta =
          await this.gestorCorrespondenciaServicio.listar(paginacionQueryDto)
        return respuesta

      default:
        throw new PreconditionFailedException('Tipo de permiso no reconocido')
    }
  }

  private async verificarPermisos(
    idOrigen: string,
    destinoTipo: TipoPermisosDerivacionEnum,
    permisosNuevos: string[]
  ) {
    const permisosExistentes =
      await this.permisoDerivacionRepositorio.listarPermisosPorOrigen(
        idOrigen,
        destinoTipo
      )

    const eliminar: string[] = []
    for (const permiso of permisosExistentes) {
      if (permisosNuevos.length === 0) {
        // eliminamos todos los permisos asignados
        eliminar.push(permiso.id)
        continue
      }

      const existe = permisosNuevos.find(
        (item) => item === `${permiso.idDestino}-${permiso.tipoDestino}`
      )

      if (!existe) {
        eliminar.push(permiso.id)
      }
    }

    const nuevos = permisosNuevos.filter(
      (item) =>
        !permisosExistentes.find(
          (item2) => `${item2.idDestino}-${item2.tipoDestino}` === item
        ) && item !== ''
    )

    return { eliminar, nuevos }
  }

  private asignarEnumPermisos(tipo: TipoPermisosDerivacionEnumValue) {
    switch (tipo) {
      case TipoPermisosDerivacionEnumValue.UNIDADES:
        return TipoPermisosDerivacionEnum.UNIDAD
      case TipoPermisosDerivacionEnumValue.CARGOS:
        return TipoPermisosDerivacionEnum.CARGO
      case TipoPermisosDerivacionEnumValue.VENTANILLA:
        return TipoPermisosDerivacionEnum.VENTANILLA
      case TipoPermisosDerivacionEnumValue.GESTOR_CORRESPONDENCIA:
        return TipoPermisosDerivacionEnum.GESTOR_CORRESPONDENCIA
      case TipoPermisosDerivacionEnumValue.VENTANILLA_DIGITAL:
        return TipoPermisosDerivacionEnum.VENTANILLA_DIGITAL
      default:
        throw new PreconditionFailedException('Tipo de permiso no reconocido')
    }
  }

  private async registrarPermiso(
    datosGuardar: CrearActualizarPermisoDerivacionDto,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const existePermiso = await this.permisoDerivacionRepositorio.buscarPermiso(
      datosGuardar.origenId,
      datosGuardar.origenTipo,
      datosGuardar.destinoId,
      datosGuardar.destinoTipo,
      transaction
    )

    if (!existePermiso) {
      await this.permisoDerivacionRepositorio.crearPermisos(
        datosGuardar,
        usuarioAuditoria,
        transaction
      )
    }
  }

  private async asignarPermisoTodasDependencias(
    origenId: string,
    origenTipo: TipoPermisosDerivacionEnum,
    destinoTipo: TipoPermisosDerivacionEnum,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    if (destinoTipo === TipoPermisosDerivacionEnum.VENTANILLA) {
      const mostrarVentanillaDigital = false
      const todasVentanillas =
        await this.ventanillaServicio.listarTodasVentanillas(
          mostrarVentanillaDigital,
          transaction
        )

      for (const ventanilla of todasVentanillas) {
        const datosGuardar: CrearActualizarPermisoDerivacionDto = {
          origenId,
          origenTipo,
          destinoId: ventanilla.id,
          destinoTipo,
        }
        // this.logInfo({ datosGuardar })
        await this.registrarPermiso(datosGuardar, usuarioAuditoria, transaction)
      }
    }

    if (destinoTipo === TipoPermisosDerivacionEnum.GESTOR_CORRESPONDENCIA) {
      const todosGestores =
        await this.gestorCorrespondenciaServicio.listarTodosGestores(
          transaction
        )

      for (const gestor of todosGestores) {
        const datosGuardar: CrearActualizarPermisoDerivacionDto = {
          origenId,
          origenTipo,
          destinoId: gestor.id,
          destinoTipo,
        }
        await this.registrarPermiso(datosGuardar, usuarioAuditoria, transaction)
      }
    }
  }

  /**
   * Obtiene todos los organismos dependientes de primer nivel del nodo raíz, todas las ventanillas y gestores de correspondencia
   *
   * @param {string} idOrganismoInicial - El ID del organismo inicial.
   * @returns {Promise<string[]>} - Lista de permisos. Ejemplo: ["0-V","0-GC","11-U","10-U","12-U"]
   *
   * Esta función primero define un conjunto de permisos de destino. Luego, busca los organismos dependientes del primer nivel del organismo inicial.
   * Para cada organismo dependiente, agrega un permiso específico al conjunto de permisos de destino.
   * Finalmente, devuelve el conjunto de permisos de destino.
   */
  private async obtenerPermisosParaOrganismoInicial(
    idOrganismoInicial: string
  ): Promise<string[]> {
    const permisosDestino: string[] = [
      TipoPermisosDerivacionEnumValue.TODAS_VENTANILLAS,
      TipoPermisosDerivacionEnumValue.TODOS_GESTORES_CORRESPONDENCIA,
    ]

    const dependientesPrimerNivel =
      await this.organismoRepository.buscarDependientesPrimerNivelDelOrganismoInicial(
        idOrganismoInicial
      )
    dependientesPrimerNivel.forEach((dependiente) => {
      permisosDestino.push(`${dependiente.id}-U`)
    })
    return permisosDestino
  }
}
