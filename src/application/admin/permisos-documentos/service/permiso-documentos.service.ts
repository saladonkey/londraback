import { Injectable, PreconditionFailedException } from '@nestjs/common'
import { BaseService } from '../../../../common/base'
import {
  CrearPermisoDocumentosDto,
  FiltroListaGruposDocumentosDto,
  FiltrosListarArbolPermisosDocumentosDto,
} from '../dto'
import { EntityManager } from 'typeorm'
import { PermisoDocumentosRepository } from '../repository'
import {
  TipoDestinoPermisosDocumentosEnum,
  TipoOrigenPermisosDocumentosEnum,
  TipoPermisosDocumentosEnumValue,
} from '../constant'
import {
  CrearActualizarPermisoDocumentosDto,
  DestinoPermisoDocumentosType,
} from '../dto/crear-permiso-documentos.dto'
import { Status } from '../../../../common/constants'
import { Messages } from '../../../../common/constants/response-messages'
import { RegionalRepository } from '../../regionales/repository'
import { EntidadRepository } from '../../entidades/repository'
import { TipoInstancia } from '../../entidades/constant'
import { ParamTipoAsignacionCargo } from '../../../../common/constants/parametro.enum'
import { OrganismoService } from '../../organismos/service'
import { UsuarioRepository } from '../../../../core/usuario/repository/usuario.repository'
import {
  DetallePermisoType,
  FuncionarioType,
  nodoOrganigramaCargoPermisosType,
  PermisoDocumentoFiltroType,
} from '../dto/filtro-listar-arbol-permisos-documentos.dto'
import { DetallePermisoDocumentosRepository } from '../repository/detalle-permiso-documentos.repository'
import { UsuarioExtendidoService } from '../../../../core/usuario/service/usuarioExtendido.service'
import { OrganismoRepository } from '../../organismos/repository'
import { UtilService } from '../../../../common/lib/util.service'

@Injectable()
export class PermisoDocumentosService extends BaseService {
  constructor(
    private permisoDocumentosRepositorio: PermisoDocumentosRepository,
    private detallePermisoDocumentosRepositorio: DetallePermisoDocumentosRepository,
    private organismoServicio: OrganismoService,
    private usuarioRepository: UsuarioRepository,
    private usuarioExtendidoService: UsuarioExtendidoService,
    private entidadRepository: EntidadRepository,
    private regionalRepository: RegionalRepository,
    private organismoRepository: OrganismoRepository
  ) {
    super()
  }

  async listarArbolObjetosConPermisosDocumentos(
    filtrosListarArbolPermisosDocumentosDto: FiltrosListarArbolPermisosDocumentosDto
  ) {
    // Obtener el tipo de organización(NACIONAL/REGIONAL)
    const entidad = await this.entidadRepository.buscarEntidad()

    if (!entidad?.tipoInstancia) {
      throw new PreconditionFailedException(Messages.ENTIDAD_NOT_FOUND)
    }

    // Obtener todos los organismos, cargos y los usuarios asignados a esos cargos
    const dataOrganigrama =
      await this.organismoServicio._listarOrganigramaCargosUsuarios()

    // Obtener todos los permisos de derivación asignados al origen
    const { idOrigen } = filtrosListarArbolPermisosDocumentosDto
    const { tipoOrigen } = filtrosListarArbolPermisosDocumentosDto

    const permisosExistentes =
      await this.permisoDocumentosRepositorio.listarPermisosPorOrigen(
        idOrigen,
        tipoOrigen
      )

    // Armar el árbol(JSON) de organismos(organigrama) con sus cargos y usuarios
    const arbolObjetosPermisosDocumentos =
      await this.obtenerArbolDeOrganigramaCargosUsuarios(
        idOrigen,
        tipoOrigen,
        dataOrganigrama,
        permisosExistentes,
        entidad.tipoInstancia as TipoInstancia,
        `${dataOrganigrama.id}-${TipoPermisosDocumentosEnumValue.UNIDADES}`
      )
    return arbolObjetosPermisosDocumentos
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

  private async obtenerArbolDeOrganigramaCargosUsuarios(
    idOrigen: string,
    tipoOrigen: string,
    dataOrganigrama,
    permisosExistentes,
    tipoInstancia: TipoInstancia,
    value?: string
  ) {
    // Determinar el tipo de Nodo
    const tipo = dataOrganigrama.tipo
      ? dataOrganigrama.tipo
      : TipoOrigenPermisosDocumentosEnum.UNIDAD
    // Determinar si el nodo debe estar "checked"
    const checked = dataOrganigrama.checked
      ? dataOrganigrama.checked
      : this.buscarObjeto(permisosExistentes, dataOrganigrama.id, tipo)
    const nodo: nodoOrganigramaCargoPermisosType = {
      value: value ? value : dataOrganigrama.id,
      tipo,
      label: dataOrganigrama.nombre,
      children: dataOrganigrama.children || [],
      checked,
      expanded: true,
      color: dataOrganigrama.color,
      datoAdicional: dataOrganigrama.datoAdicional?.join(','),
      className: dataOrganigrama.className || 'nodo',
      detalleDocumentos:
        await this.permisoDocumentosRepositorio.buscarPermisoPorOrigenDestino(
          idOrigen,
          tipoOrigen === TipoOrigenPermisosDocumentosEnum.UNIDAD
            ? TipoOrigenPermisosDocumentosEnum.UNIDAD
            : TipoOrigenPermisosDocumentosEnum.USUARIO,
          dataOrganigrama.id.split('-')[0],
          tipo
        ),
    }
    nodo.checked = checked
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
        child.checked = checked || nodo.checked
        if (child.cargos && child.cargos.length > 0) {
          await Promise.all(
            child.cargos.map(async (item) => {
              if (item.viewUsuarioCargo.length > 0) {
                const funcionario = item.viewUsuarioCargo?.[0]
                if (
                  item.viewUsuarioCargo?.[0] &&
                  item.viewUsuarioCargo?.[0].tipoAsignacion ===
                    ParamTipoAsignacionCargo.TITULAR
                ) {
                  const permisos =
                    await this.permisoDocumentosRepositorio.buscarPermisoPorOrigenDestino(
                      idOrigen,
                      tipoOrigen === TipoOrigenPermisosDocumentosEnum.UNIDAD
                        ? TipoOrigenPermisosDocumentosEnum.UNIDAD
                        : TipoOrigenPermisosDocumentosEnum.USUARIO,
                      funcionario.id,
                      TipoDestinoPermisosDocumentosEnum.USUARIO
                    )
                  const nombreCargoAsignado =
                    UtilService.armarNombreCargoAsignado({
                      tituloCargo: funcionario.nombreCompleto,
                      esInterino:
                        funcionario.paramTipoAsignacion ===
                        ParamTipoAsignacionCargo.INTERINO,
                    })
                  const usuario: FuncionarioType = {
                    id: `${funcionario.idUsuario}-${TipoPermisosDocumentosEnumValue.USUARIO}`,
                    value: `${funcionario.idUsuario}-${TipoPermisosDocumentosEnumValue.USUARIO}`,
                    tipo: TipoDestinoPermisosDocumentosEnum.USUARIO,
                    nombre: nombreCargoAsignado,
                    label: nombreCargoAsignado,
                    checked: permisos.length !== 0 || nodo.checked,
                    expanded: true,
                    disabled: false,
                    color: child.color,
                    datoAdicional: [item.nombre],
                    className: `usuario-${funcionario.idUsuario} regional-${funcionario.idUsuario}-${TipoPermisosDocumentosEnumValue.USUARIO}`,
                    detalleDocumentos: permisos,
                  }
                  //Verificar si el cargo este activo y no sea el mismo que el que selecciono
                  if (item.estado === Status.ACTIVE) {
                    //preguntamos si el filtro es de tipo CARGO

                    if (
                      tipoOrigen === TipoDestinoPermisosDocumentosEnum.UNIDAD
                    ) {
                      child.dependencias?.push(usuario)
                    } else {
                      if (
                        usuario.id !==
                        `${idOrigen}-${TipoPermisosDocumentosEnumValue.USUARIO}`
                      )
                        child.dependencias?.push(usuario)
                    }
                  }
                }
              }
            })
          )
        }
        const etiquetaSigla =
          tipoInstancia === TipoInstancia.REGIONAL &&
          infoRegional?.siglaRegional
            ? infoRegional.siglaRegional + ' - '
            : ''
        child.nombre = `${etiquetaSigla}${child.nombre}`

        if (child.sigla) {
          child.id = `${child.id}-${TipoPermisosDocumentosEnumValue.UNIDADES}`
          child.className = `regional-${child.id}`
        }

        const nuevoChild = await this.obtenerArbolDeOrganigramaCargosUsuarios(
          idOrigen,
          tipoOrigen,
          child,
          permisosExistentes,
          tipoInstancia,
          undefined
        ) // Llamada recursiva para los hijos

        if (child.estado === Status.ACTIVE || child.estado === undefined) {
          nodo.children?.push(nuevoChild)
        }
      }
    }
    return nodo
  }

  /**
   * Establece los permisos por defecto para que los jefes de las regionales se comuniquen entre si
   * @param datos
   * @param usuarioAuditoria
   */
  async crearPermisoDocumentos(
    datos: CrearPermisoDocumentosDto,
    usuarioAuditoria: string
  ) {
    const { origenTipo, origenId } = datos
    const { destino } = datos

    // verificamos que exista el origen
    let origen: any
    switch (origenTipo) {
      case TipoOrigenPermisosDocumentosEnum.UNIDAD:
        origen = await this.organismoServicio._buscarPorId(origenId)
        break

      case TipoOrigenPermisosDocumentosEnum.USUARIO:
        origen = await this.usuarioRepository.buscarPorId(origenId)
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

        const destinoId = item.destino.split('-')[0]
        const destinoTipo = this.asignarEnumPermisos(
          item.destino.split('-')[1] as TipoPermisosDocumentosEnumValue
        )

        if (!destinoId || !destinoTipo) {
          throw new PreconditionFailedException(
            `El destino para asignar el permiso no se encontró o no contiene un estado valido`
          )
        }

        switch (destinoTipo) {
          case TipoDestinoPermisosDocumentosEnum.UNIDAD:
            destinoResult = await this.organismoServicio._buscarPorId(destinoId)
            break

          case TipoDestinoPermisosDocumentosEnum.USUARIO:
            destinoResult = await this.usuarioRepository.buscarPorId(destinoId)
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
        await this.detallePermisoDocumentosRepositorio.eliminarDetallesPermisos(
          eliminar,
          transaction
        )
        await this.permisoDocumentosRepositorio.eliminarPermisos(
          eliminar,
          transaction
        )
      }

      if (nuevos.length > 0) {
        for (const item of nuevos) {
          const destinoId = item.destino.split('-')[0]
          const destinoTipo = this.asignarEnumPermisos(
            item.destino.split('-')[1] as TipoPermisosDocumentosEnumValue
          )
          const datosGuardar: CrearActualizarPermisoDocumentosDto = {
            origenId,
            origenTipo,
            destinoId,
            destinoTipo: destinoTipo as TipoDestinoPermisosDocumentosEnum,
            detallesPermiso: item.detallesPermiso,
            tipoDocumentos: datos.tipoDocumentos,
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

    return await this.regionalRepository.runTransaction(op)
  }

  private async verificarPermisos(
    idOrigen: string,
    destinoTipo: TipoOrigenPermisosDocumentosEnum,
    permisosNuevos: DestinoPermisoDocumentosType[]
  ) {
    const permisosExistentes =
      await this.permisoDocumentosRepositorio.listarPermisosPorOrigen(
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
        (item) => item.destino === `${permiso.idDestino}-${permiso.tipoDestino}`
      )

      if (!existe) {
        eliminar.push(permiso.id)
      }
    }

    const nuevos = permisosNuevos.filter(
      (item) =>
        !permisosExistentes.find(
          (item2) => `${item2.idDestino}-${item2.tipoDestino}` === item.destino
        ) && item.destino !== ''
    )

    return { eliminar, nuevos }
  }

  private asignarEnumPermisos(tipo: TipoPermisosDocumentosEnumValue) {
    switch (tipo) {
      case TipoPermisosDocumentosEnumValue.UNIDADES:
        return TipoDestinoPermisosDocumentosEnum.UNIDAD
      case TipoPermisosDocumentosEnumValue.USUARIO:
        return TipoDestinoPermisosDocumentosEnum.USUARIO
      default:
        throw new PreconditionFailedException('Tipo de permiso no reconocido')
    }
  }

  private async registrarPermiso(
    datosGuardar: CrearActualizarPermisoDocumentosDto,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const existePermiso = await this.permisoDocumentosRepositorio.buscarPermiso(
      datosGuardar.origenId,
      datosGuardar.origenTipo,
      datosGuardar.destinoId,
      datosGuardar.destinoTipo,
      transaction
    )

    if (!existePermiso) {
      const result = await this.permisoDocumentosRepositorio.crearPermisos(
        datosGuardar,
        usuarioAuditoria,
        transaction
      )
      await this.detallePermisoDocumentosRepositorio.crearMultiplesDetallePermisos(
        datosGuardar.detallesPermiso,
        result.id,
        usuarioAuditoria,
        transaction
      )
    }
  }

  async listarGrupos(
    tipo: TipoOrigenPermisosDocumentosEnum,
    paginacionQueryDto: FiltroListaGruposDocumentosDto
  ) {
    let respuesta: [any[], number]
    switch (tipo) {
      case TipoOrigenPermisosDocumentosEnum.UNIDAD:
        respuesta = await this.organismoServicio.listar(paginacionQueryDto)
        // eslint-disable-next-line no-case-declarations
        const entidadRaiz =
          await this.organismoServicio._buscarOrganismoInicial()
        respuesta[0].reverse()
        if (entidadRaiz) {
          const responseRaiz = {
            estado: entidadRaiz.estado || '',
            estadoRegional:
              entidadRaiz.organismoRegional?.regional?.estado || '',
            id: entidadRaiz.id,
            nombre: entidadRaiz.nombre,
            sigla: entidadRaiz.sigla,
            idOrganismoPadre: entidadRaiz.idOrganismoPadre,
            idRegional: entidadRaiz.organismoRegional?.regional?.id,
            nombreRegional: entidadRaiz.organismoRegional?.regional?.nombre,
            colorRegional: entidadRaiz.organismoRegional?.regional?.color,
          }
          respuesta[0].push(responseRaiz)
          respuesta[1]++
        }
        respuesta[0].reverse()
        return respuesta
      case TipoOrigenPermisosDocumentosEnum.USUARIO: {
        const usuarios =
          await this.usuarioExtendidoService.listarUsuariosInternos(
            paginacionQueryDto
          )

        const listaUsuarios = usuarios[0].map((usuario) => {
          const nombres = usuario.persona.nombres || ''
          const primerApellido = usuario.persona.primerApellido || ''
          const segundoApellido = usuario.persona.segundoApellido || ''
          const user = {
            id: usuario.id,
            nombre: `${nombres} ${primerApellido} ${segundoApellido}`,
          }
          return user
        })
        const resultado: [any[], number] = [listaUsuarios, listaUsuarios.length]
        return resultado
      }
      default:
        throw new PreconditionFailedException('Tipo de permiso no reconocido')
    }
  }

  async listarPermisosParaFiltros(
    idOrigenUsuario: string,
    idOrigenUnidad: string
  ) {
    const permisosSinDocumentos =
      await this.permisoDocumentosRepositorio.listarIdsPermisosPorOrigenSinDocumentos(
        idOrigenUsuario,
        idOrigenUnidad
      )

    const detallesPermiso: DetallePermisoType[] = await Promise.all(
      permisosSinDocumentos.map(async (permiso) => ({
        idPlantillas: permiso.detallesPermiso.map(
          (detalle) => detalle.idPlantilla || ''
        ),
        idUnidadesDestino:
          permiso.tipoDestino ===
          TipoOrigenPermisosDocumentosEnum.UNIDAD.toString()
            ? await this.obtenerIdUnidades(permiso.idDestino)
            : null,
        idUsuarioDestino:
          permiso.tipoDestino ===
          TipoOrigenPermisosDocumentosEnum.USUARIO.toString()
            ? permiso.idDestino
            : null,
        tipoDocumentos:
          permiso.tipoDocumentos.length !== 0
            ? permiso.tipoDocumentos
                .split(',')
                .map((elemento) => elemento.trim())
            : [],
      }))
    )

    const destinoPermiso: PermisoDocumentoFiltroType = {
      idUsuario: idOrigenUsuario,
      idUnidad: idOrigenUnidad,
      permisos: detallesPermiso,
      idDocumentos:
        (await this.obtenerArrayIdDocumentos(
          idOrigenUsuario,
          idOrigenUnidad
        )) || [],
    }
    return destinoPermiso
  }

  async obtenerIdUnidades(idUnidad: string) {
    const ormanismo = await this.organismoRepository.buscarPorId(idUnidad)
    if (!ormanismo) return null
    const unidades =
      await this.organismoRepository.listarDependientes(ormanismo)
    return unidades.map((unidad) => unidad.id)
  }

  async buscarPermisosPorOrigen(idOrigen: string, tipoOrigen: string) {
    return await this.permisoDocumentosRepositorio.listarPermisosPorOrigen(
      idOrigen,
      tipoOrigen
    )
  }

  async obtenerArrayIdDocumentos(
    idOrigenUsuario: string,
    idOrigenUnidad: string
  ) {
    const permisosSinPlantilla =
      await this.permisoDocumentosRepositorio.listarIdsPermisosPorOrigenSinPlantillas(
        idOrigenUsuario,
        idOrigenUnidad
      )
    const idDocumentos = permisosSinPlantilla.flatMap((permiso) =>
      permiso.detallesPermiso.map((detalle) => detalle.idDocumento || '')
    )

    return idDocumentos
  }

  async listarPermisosPorOrigen(
    origen: FiltrosListarArbolPermisosDocumentosDto
  ) {
    const permisos = await this.buscarPermisosPorOrigen(
      origen.idOrigen,
      origen.tipoOrigen
    )
    const response = permisos.map((permiso) => {
      const detallesPermiso = permiso.detallesPermiso.reduce(
        (acc: any, current) => {
          const existingIndex = acc.findIndex(
            (item: any) => item.idPlantilla === current.idPlantilla
          )

          if (existingIndex !== -1) {
            acc[existingIndex].idDocumentos!.push(current.idDocumento!)
          } else {
            acc.push({
              idPlantilla: current.idPlantilla,
              idDocumentos: current.idDocumento ? [current.idDocumento] : [],
            })
          }

          return acc
        },
        []
      )
      const responsePermiso = {
        destino: `${permiso.idDestino}-${permiso.tipoDestino === TipoDestinoPermisosDocumentosEnum.UNIDAD ? 'U' : 'F'}`,
        tipoDocumentos:
          permiso.tipoDocumentos.length !== 0
            ? permiso.tipoDocumentos
                .split(',')
                .map((elemento) => elemento.trim())
            : [],
        detallesPermiso: detallesPermiso.length !== 0 ? detallesPermiso : [],
      }
      return responsePermiso
    })

    return response
  }
}
