import { EntityManager } from 'typeorm'
import { BaseService } from '../../../../../common/base'
import { UtilService } from '../../../../../common/lib/util.service'
import { IdRolEnum, RolEnum } from '../../../../../core/authorization/rol.enum'
import { FiltrosUsuarioDto } from '../../../../../core/usuario/dto/filtros-usuario.dto'
import { UsuarioExtendidoService } from '../../../../../core/usuario/service/usuarioExtendido.service'
import {
  AsignacionesRolesDto,
  InfoCargo,
  InfoComision,
  InfoRol,
  InfoUsuarioDto,
  RespuestaHistoricoComisionDto,
  RespuestaListaUsuariosInternosDto,
} from '../../dto'
import { Injectable, PreconditionFailedException } from '@nestjs/common'
import { Messages } from '../../../../../common/constants/response-messages'
import { PaginacionQueryDto } from '../../../../../common/dto/paginacion-query.dto'
import {
  TrayectoriaUsuarioCargoService,
  UsuarioCargoService,
} from '../../../cargos/service'
import { AsignacionDeCargosDto } from '../../dto/respuesta-buscar-usuario-interno.dto'
import { RolService } from '../../../../../core/authorization/service/rol.service'
import { ComisionUsuarioService } from '../../../organismos/service'
import dayjs from 'dayjs'
import { RespuestaListaUsuariosInternosREgionalDto } from '../../dto/respuesta-usuarios-internos.dto'
import {
  ParamTipoAsignacionCargo,
  ParamTipoParticipanteHR,
} from '../../../../../common/constants/parametro.enum'
import { UsuarioCargoEstado } from '../../../cargos/constant'
import {
  UsuarioGestorCorrespondenciaEstado,
  UsuarioSecretarioEstado,
  UsuarioVentanillaEstado,
} from '../../constant'
import { ComisionUsuarioEstado } from '../../../organismos/constant'

@Injectable()
export class ConsultaUsuarioInternoService extends BaseService {
  constructor(
    private rolServicio: RolService,
    private usuarioExtendidoServicio: UsuarioExtendidoService,
    private trayectoriaUsuarioCargoServicio: TrayectoriaUsuarioCargoService,
    private comisionUsuarioServicio: ComisionUsuarioService,
    private usuarioCargoServicio: UsuarioCargoService
  ) {
    super()
  }

  async listarUsuariosInternos(paginacionQueryDto: FiltrosUsuarioDto) {
    const listaUsuarios =
      await this.usuarioExtendidoServicio.listarUsuariosInternos(
        paginacionQueryDto
      )

    const respuesta: RespuestaListaUsuariosInternosDto[] =
      listaUsuarios[0]?.map((usuario) => {
        const nombreUsuario = UtilService.armarNombreCompleto(usuario.persona)
        const foto = usuario.persona.fotoPerfil

        const usuarioList: RespuestaListaUsuariosInternosDto = {
          estado: usuario.estado,
          urlFotoPerfil: foto
            ? UtilService.armarURLSegura(
                String(process.env.URL_BACKEND),
                `storage/foto-perfil`,
                foto
              )
            : undefined,
          estadoJustificacion: usuario.justificacionCambioEstado,
          id: usuario.id,
          roles: usuario.usuarioRol?.map((rol) => {
            const asignaciones: AsignacionesRolesDto[] = []

            if (rol.idRol === IdRolEnum.SECRETARIO) {
              for (const asignacion of usuario.usuarioSecretario) {
                asignaciones.push({
                  idAsignacion: asignacion.id,
                  idTipoAsignacion: asignacion.cargoSecretario?.id,
                  tipoAsignacion: RolEnum.SECRETARIO,
                  nombre: asignacion.cargoSecretario?.nombre,
                })
              }
            }

            if (rol.idRol === IdRolEnum.GESTOR_CORRESPONDENCIA) {
              for (const asignacion of usuario.usuarioGestorList) {
                if (asignacion.gestorCorrespondencia.gestorSalida) continue
                asignaciones.push({
                  idAsignacion: asignacion.id,
                  idTipoAsignacion: asignacion.gestorCorrespondencia?.id,
                  tipoAsignacion: RolEnum.GESTOR_CORRESPONDENCIA,
                  nombre: asignacion.gestorCorrespondencia?.nombre,
                })
              }
            }

            if (rol.idRol === IdRolEnum.GESTOR_SALIDA) {
              for (const asignacion of usuario.usuarioGestorList) {
                if (!asignacion.gestorCorrespondencia.gestorSalida) continue
                asignaciones.push({
                  idAsignacion: asignacion.id,
                  idTipoAsignacion: asignacion.gestorCorrespondencia?.id,
                  tipoAsignacion: RolEnum.GESTOR_SALIDA,
                  nombre: asignacion.gestorCorrespondencia?.nombre,
                })
              }
            }

            if (rol.idRol === IdRolEnum.VENTANILLA) {
              for (const asignacion of usuario.usuarioVentanillaList) {
                asignaciones.push({
                  idAsignacion: asignacion.id,
                  idTipoAsignacion: asignacion.ventanilla?.id,
                  tipoAsignacion: RolEnum.VENTANILLA,
                  nombre: asignacion.ventanilla?.nombre,
                })
              }
            }
            return {
              idRol: rol.idRol,
              idUsuarioRol: rol.id,
              nombre: rol.rol.nombre,
              asignaciones: asignaciones,
            }
          }),
          administradorEntidad: usuario.usuarioRol?.some((rol) => {
            return rol.idRol === IdRolEnum.ADMINISTRADOR_ENTIDAD
          }),
          nombre: nombreUsuario.toUpperCase(),
          genero: usuario.persona?.genero || '',
          tipoDocumento: usuario.persona?.tipoDocumento,
          nroDocumento: usuario.persona?.nroDocumento,
          fechaNacimiento: usuario.persona?.fechaNacimiento,
          cargos: usuario.usuarioCargo
            ?.filter(
              (uCargo) =>
                uCargo?.estado === UsuarioCargoEstado.ACTIVO ||
                uCargo?.estado === UsuarioCargoEstado.PENDIENTE ||
                uCargo?.estado === UsuarioCargoEstado.AUSENTE
            )
            .map((uCargo) => {
              return {
                idUsuarioCargo: uCargo.id,
                tipoAsignacion: uCargo.tipoAsignacion,
                fechaInicio: dayjs(uCargo.fechaInicio).format('YYYY-MM-DD'),
                fechaFin: uCargo.fechaFin
                  ? dayjs(uCargo.fechaFin).format('YYYY-MM-DD')
                  : undefined,
                idCargo: uCargo.cargo?.id,
                nombre: `${uCargo.cargo?.nombre} - ${uCargo.cargo?.numeroAsignacion}`,
                estado: uCargo?.estado, // estado de la asignación (usuario_cargo)
                estadoCargo: uCargo?.cargo?.estado,
                organismo: {
                  id: uCargo.cargo?.organismo?.id,
                  nombre: uCargo.cargo?.organismo?.nombre,
                  estado: uCargo.cargo?.organismo?.estado,
                },
              }
            }),
          comisiones: usuario.usuarioComision?.map((comision) => {
            return {
              idUsuarioComision: comision.id,
              idOrganismo: comision.organismo.id,
              organismo: comision.organismo.nombre,
            }
          }),
        }

        usuarioList.roles = (usuarioList.roles || []).sort((a, b) =>
          a.nombre.localeCompare(b.nombre)
        )

        return usuarioList
      })

    const respuestaPaginada: [RespuestaListaUsuariosInternosDto[], number] = [
      respuesta,
      listaUsuarios[1],
    ]

    return respuestaPaginada
  }

  async listarUsuariosInternosRegional(paginacionQueryDto: FiltrosUsuarioDto) {
    const listaUsuarios =
      await this.usuarioExtendidoServicio.listarUsuariosInternosRegional(
        paginacionQueryDto
      )

    const respuesta: RespuestaListaUsuariosInternosREgionalDto[] =
      listaUsuarios[0]?.map((usuario) => {
        const nombreUsuario = UtilService.armarNombreCompleto(usuario.persona)
        const usuarioList: RespuestaListaUsuariosInternosREgionalDto = {
          estado: usuario.estado,
          id: usuario.id,
          nombre: nombreUsuario.toUpperCase(),
          tipoDocumento: usuario.persona?.tipoDocumento,
          nroDocumento: usuario.persona?.nroDocumento,
          fechaNacimiento: usuario.persona?.fechaNacimiento,
        }
        return usuarioList
      })
    const respuestaPaginada: [
      RespuestaListaUsuariosInternosREgionalDto[],
      number,
    ] = [respuesta, listaUsuarios[1]]

    return respuestaPaginada
  }

  async buscarUsuarioInternoPorId(
    idUsuario: string,
    transaction?: EntityManager
  ): Promise<InfoUsuarioDto> {
    const usuario =
      await this.usuarioExtendidoServicio.buscarUsuarioInternoPorId(
        idUsuario,
        transaction
      )

    if (!usuario) {
      throw new PreconditionFailedException(Messages.USER_NOT_FOUND)
    }

    const ciudadanoEntidad =
      usuario.persona.ciudadanoEntidadList.length > 0
        ? usuario.persona.ciudadanoEntidadList[0]
        : null

    const infoUsuario: InfoUsuarioDto = {
      id: usuario.id,
      datosUsuario: {
        usuario: usuario.usuario,
        estado: usuario.estado,
        estadoJustificacion: usuario.justificacionCambioEstado,
      },
      datosPersonales: {
        fechaNacimiento: usuario.persona.fechaNacimiento
          ? dayjs(usuario.persona.fechaNacimiento).format('YYYY-MM-DD')
          : '',
        nroDocumento: usuario.persona.nroDocumento || '',
        tipoDocumento: usuario.persona.tipoDocumento || '',
        nombres: usuario.persona.nombres || '',
        primerApellido: usuario.persona.primerApellido || '',
        segundoApellido: usuario.persona.segundoApellido || '',
        genero: usuario.persona.genero || '',
        fotoPerfil: usuario.persona.fotoPerfil || '',
      },
      datosContacto: {
        correoElectronico: usuario.correoElectronico || '',
        telefono: usuario.persona.telefono || '',
      },
      cargos: [],
      comisiones: [],
      roles: [],
      ciudadanoEntidad: ciudadanoEntidad
        ? {
            nombre: ciudadanoEntidad.entidad.nombre,
            sigla: ciudadanoEntidad.entidad.sigla,
          }
        : null,
    }

    usuario.usuarioRol.forEach((usuarioRol) => {
      if (usuarioRol.idRol === IdRolEnum.ENTIDAD_PUBLICA) {
        const rol: InfoRol = {
          rowId: `rowId_${usuarioRol.id}_entidad`,
          idUsuarioRol: usuarioRol.id,
          idRol: usuarioRol.idRol,
          rol: usuarioRol.rol.nombre,
          idRegional: '',
          regional: '',
          idVentanilla: '',
          ventanilla: '',
          idGestor: '',
          gestor: '',
          idCargo: '',
          cargo: '',
          estado: usuarioRol.estado,
        }
        infoUsuario.roles.push(rol)
      }
      if (usuarioRol.idRol === IdRolEnum.CIUDADANO) {
        const rol: InfoRol = {
          rowId: `rowId_${usuarioRol.id}_ciudadano`,
          idUsuarioRol: usuarioRol.id,
          idRol: usuarioRol.idRol,
          rol: usuarioRol.rol.nombre,
          idRegional: '',
          regional: '',
          idVentanilla: '',
          ventanilla: '',
          idGestor: '',
          gestor: '',
          idCargo: '',
          cargo: '',
          estado: usuarioRol.estado,
        }
        infoUsuario.roles.push(rol)
      }
      if (usuarioRol.idRol === IdRolEnum.FUNCIONARIO) {
        const rol: InfoRol = {
          rowId: `rowId_${usuarioRol.id}_funcionario`,
          idUsuarioRol: usuarioRol.id,
          idRol: usuarioRol.idRol,
          rol: usuarioRol.rol.nombre,
          idRegional: '',
          regional: '',
          idVentanilla: '',
          ventanilla: '',
          idGestor: '',
          gestor: '',
          idCargo: '',
          cargo: '',
          estado: usuarioRol.estado,
        }
        infoUsuario.roles.push(rol)
      }
      if (usuarioRol.idRol === IdRolEnum.ADMINISTRADOR_ENTIDAD) {
        const rol: InfoRol = {
          rowId: `rowId_${usuarioRol.id}_admin`,
          idUsuarioRol: usuarioRol.id,
          idRol: usuarioRol.idRol,
          rol: usuarioRol.rol.nombre,
          idRegional: '',
          regional: '',
          idVentanilla: '',
          ventanilla: '',
          idGestor: '',
          gestor: '',
          idCargo: '',
          cargo: '',
          estado: usuarioRol.estado,
        }
        infoUsuario.roles.push(rol)
      }
      if (usuarioRol.idRol === IdRolEnum.VENTANILLA) {
        usuario.usuarioVentanillaList
          .filter(
            (uVentanilla) =>
              uVentanilla.estado === UsuarioVentanillaEstado.ACTIVO
          )
          .forEach((usuarioVentanilla) => {
            const rol: InfoRol = {
              rowId: `rowId_${usuarioRol.id}_ventanilla_${usuarioVentanilla.id}`,
              idUsuarioRol: usuarioRol.id,
              idRol: usuarioRol.idRol,
              rol: usuarioRol.rol.nombre,
              idRegional: '',
              regional: '',
              idVentanilla: usuarioVentanilla.ventanilla.id,
              ventanilla: usuarioVentanilla.ventanilla.nombre,
              idGestor: '',
              gestor: '',
              idCargo: '',
              cargo: '',
              estado: usuarioRol.estado,
            }
            infoUsuario.roles.push(rol)
          })
      }
      if (usuarioRol.idRol === IdRolEnum.GESTOR_CORRESPONDENCIA) {
        usuario.usuarioGestorList
          .filter(
            (uGestor) =>
              uGestor.estado === UsuarioGestorCorrespondenciaEstado.ACTIVO &&
              !uGestor.gestorCorrespondencia.gestorSalida
          )
          .forEach((usuarioGestor) => {
            const rol: InfoRol = {
              rowId: `rowId_${usuarioRol.id}_gestor_${usuarioGestor.id}`,
              idUsuarioRol: usuarioRol.id,
              idRol: usuarioRol.idRol,
              rol: usuarioRol.rol.nombre,
              idRegional: '',
              regional: '',
              idVentanilla: '',
              ventanilla: '',
              idGestor: usuarioGestor.gestorCorrespondencia.id,
              gestor: usuarioGestor.gestorCorrespondencia.nombre,
              idCargo: '',
              cargo: '',
              estado: usuarioRol.estado,
            }
            infoUsuario.roles.push(rol)
          })
      }

      if (usuarioRol.idRol === IdRolEnum.GESTOR_SALIDA) {
        usuario.usuarioGestorList
          .filter(
            (uGestor) =>
              uGestor.estado === UsuarioGestorCorrespondenciaEstado.ACTIVO &&
              uGestor.gestorCorrespondencia.gestorSalida
          )
          .forEach((usuarioGestor) => {
            const rol: InfoRol = {
              rowId: `rowId_${usuarioRol.id}_gestor_${usuarioGestor.id}`,
              idUsuarioRol: usuarioRol.id,
              idRol: usuarioRol.idRol,
              rol: usuarioRol.rol.nombre,
              idRegional: '',
              regional: '',
              idVentanilla: '',
              ventanilla: '',
              idGestor: usuarioGestor.gestorCorrespondencia.id,
              gestor: usuarioGestor.gestorCorrespondencia.nombre,
              idCargo: '',
              cargo: '',
              estado: usuarioRol.estado,
            }
            infoUsuario.roles.push(rol)
          })
      }

      if (usuarioRol.idRol === IdRolEnum.SECRETARIO) {
        usuario.usuarioSecretario
          .filter(
            (uSecretario) =>
              uSecretario.estado === UsuarioSecretarioEstado.ACTIVO
          )
          .forEach((usuarioSecretario) => {
            const rol: InfoRol = {
              rowId: `rowId_${usuarioRol.id}_secretario_${usuarioSecretario.id}`,
              idUsuarioRol: usuarioRol.id,
              idRol: usuarioRol.idRol,
              rol: usuarioRol.rol.nombre,
              idRegional: '',
              regional: '',
              idVentanilla: '',
              ventanilla: '',
              idGestor: '',
              gestor: '',
              idCargo: usuarioSecretario.cargoSecretario.id,
              cargo: usuarioSecretario.cargoSecretario.nombre,
              estado: usuarioRol.estado,
            }
            infoUsuario.roles.push(rol)
          })
      }
      if (usuarioRol.idRol === IdRolEnum.ADMINISTRADOR_CONTACTOS) {
        const rol: InfoRol = {
          rowId: `rowId_${usuarioRol.id}_admin_contactos`,
          idUsuarioRol: usuarioRol.id,
          idRol: usuarioRol.idRol,
          rol: usuarioRol.rol.nombre,
          idRegional: '',
          regional: '',
          idVentanilla: '',
          ventanilla: '',
          idGestor: '',
          gestor: '',
          idCargo: '',
          cargo: '',
          estado: usuarioRol.estado,
        }
        infoUsuario.roles.push(rol)
      }
    })

    infoUsuario.cargos = usuario.usuarioCargo
      .filter(
        (usuarioCargo) =>
          usuarioCargo.estado === UsuarioCargoEstado.ACTIVO ||
          usuarioCargo.estado === UsuarioCargoEstado.PENDIENTE ||
          usuarioCargo.estado === UsuarioCargoEstado.AUSENTE
      )
      .map((usuarioCargo) => {
        const cargo: InfoCargo = {
          rowId: `rowId_${usuarioCargo.id}`,
          estado: usuarioCargo.estado,
          estadoCargo: usuarioCargo.cargo.estado,
          fechaFin: usuarioCargo.fechaFin
            ? dayjs(usuarioCargo.fechaFin).format('YYYY-MM-DD HH:mm.ss')
            : '',
          fechaInicio: dayjs(usuarioCargo.fechaInicio).format(
            'YYYY-MM-DD HH:mm.ss'
          ),
          idCargo: usuarioCargo.cargo.id,
          cargo: `${usuarioCargo.cargo?.nombre} - ${usuarioCargo.cargo?.numeroAsignacion}`,
          idRegional: usuarioCargo.cargo.organismo.organismoRegional.idRegional,
          regional:
            usuarioCargo.cargo.organismo.organismoRegional.regional.nombre,
          colorRegional:
            usuarioCargo.cargo.organismo.organismoRegional.regional.color,
          idUsuarioCargo: usuarioCargo.id,
          organismo: usuarioCargo.cargo.organismo.nombre,
          paramTipoAsignacion: usuarioCargo.tipoAsignacion,
          tipoAsignacion: usuarioCargo.paramTipoAsignacion.nombre,
          docInterino: usuarioCargo.docInterino
            ? {
                id: usuarioCargo.docInterino.id,
                cite: usuarioCargo.docInterino.cite.cite,
                asunto: usuarioCargo.docInterino.resumen.asunto || '',
              }
            : undefined,
        }
        return cargo
      })

    infoUsuario.comisiones = usuario.usuarioComision
      .filter(
        (uComision) =>
          uComision.estado === ComisionUsuarioEstado.ACTIVO ||
          uComision.estado === ComisionUsuarioEstado.PENDIENTE
      )
      .map((usuarioComision) => {
        const comision: InfoComision = {
          rowId: `rowId_${usuarioComision.id}`,
          idUsuarioComision: usuarioComision.id,
          idOrganismo: usuarioComision.idOrganismo,
          organismo: usuarioComision.organismo.nombre,
          idRegional: usuarioComision.organismo.organismoRegional.regional.id,
          regional: usuarioComision.organismo.organismoRegional.regional.nombre,
          fechaInicio: dayjs(usuarioComision.fechaInicio).format('YYYY-MM-DD'),
          fechaFin: usuarioComision.fechaFin
            ? dayjs(usuarioComision.fechaFin).format('YYYY-MM-DD')
            : '',
          estado: usuarioComision.estado,
        }
        return comision
      })

    return infoUsuario
  }

  async listarHistoricoCargosUsuarioInterno(
    idUsuario: string,
    paginacionQueryDto: PaginacionQueryDto
  ) {
    const usuario =
      await this.usuarioExtendidoServicio.buscarUsuarioInternoPorId(idUsuario)

    if (!usuario) {
      throw new PreconditionFailedException(Messages.USER_NOT_FOUND)
    }

    const historicoAsignacionesCargos =
      await this.trayectoriaUsuarioCargoServicio.listarHistoricoUsuarioCargo(
        idUsuario,
        paginacionQueryDto
      )

    const result: AsignacionDeCargosDto[] = historicoAsignacionesCargos[0]?.map(
      (asignacionCargo) => {
        return {
          id: asignacionCargo.id,
          idUsuario: asignacionCargo.idUsuario,
          nombreOrganismo: asignacionCargo.cargo?.organismo?.nombre,
          idCargo: asignacionCargo.cargo?.id,
          nombreCargo: asignacionCargo.cargo?.nombre,
          estado: asignacionCargo.estado,
          fechaInicio: dayjs(asignacionCargo.fechaInicio).format('YYYY-MM-DD'),
          fechaFin: dayjs(asignacionCargo.fechaFin).format('YYYY-MM-DD'),
          paramTipoAsignacion: asignacionCargo.paramTipoAsignacion,
        }
      }
    )

    const respuestaPaginada: [AsignacionDeCargosDto[], number] = [
      result,
      historicoAsignacionesCargos[1],
    ]

    return respuestaPaginada
  }

  async listarHistoricoComisionUsuarioInterno(
    idUsuario: string,
    paginacionQueryDto: PaginacionQueryDto
  ) {
    const usuario =
      await this.usuarioExtendidoServicio.buscarUsuarioInternoPorId(idUsuario)

    if (!usuario) {
      throw new PreconditionFailedException(Messages.USER_NOT_FOUND)
    }

    const historicoComisiones =
      await this.comisionUsuarioServicio.listarHistoricoComisionUsuario(
        idUsuario,
        paginacionQueryDto
      )

    const result: RespuestaHistoricoComisionDto[] = historicoComisiones[0]?.map(
      (asignacionCargo) => {
        return {
          id: asignacionCargo.id,
          idUsuario: asignacionCargo.idUsuario,
          nombreOrganismo: asignacionCargo.organismo?.nombre,
          estado: asignacionCargo.estado,
          fechaInicio: dayjs(asignacionCargo.fechaInicio).format('YYYY-MM-DD'),
          fechaFin: dayjs(asignacionCargo.fechaFin).format('YYYY-MM-DD'),
        }
      }
    )

    const respuestaPaginada: [RespuestaHistoricoComisionDto[], number] = [
      result,
      historicoComisiones[1],
    ]

    return respuestaPaginada
  }

  async listarRolesUsuariosInternos() {
    return await this.rolServicio.listar()
  }

  async listarAsignacionesUsuarioPorTipo(
    idUsuario: string,
    tipo: ParamTipoParticipanteHR,
    transaction?: EntityManager
  ) {
    switch (tipo) {
      case ParamTipoParticipanteHR.CARGO:
        return await this.usuarioCargoServicio.listarTodasAsignacionesUsuario(
          idUsuario,
          transaction
        )
      case ParamTipoParticipanteHR.USUARIO:
        return []
      default:
        return []
    }
  }

  async verificarCargoActivoUsuario(
    idUsuario: string,
    idCargo: string,
    mensaje: string,
    transaction?: EntityManager
  ) {
    return await this.usuarioCargoServicio.verificarCargoActivo(
      idUsuario,
      idCargo,
      mensaje,
      transaction
    )
  }

  async contarUsuariosActivosPorRol(
    idRol: string,
    idUsuarioExcluir: string,
    transaccion?: EntityManager
  ) {
    return await this.usuarioExtendidoServicio.contarUsuariosActivosPorRol(
      idRol,
      idUsuarioExcluir,
      transaccion
    )
  }

  async obtenerUsuarioCargoTitular(
    idCargo: string,
    estados: UsuarioCargoEstado[],
    transaction?: EntityManager
  ) {
    return await this.usuarioCargoServicio.obtenerUsuarioPorCargo(
      idCargo,
      ParamTipoAsignacionCargo.TITULAR,
      estados,
      transaction
    )
  }

  async obtenerUsuarioCargoInterino(
    idCargo: string,
    estados: UsuarioCargoEstado[],
    transaction?: EntityManager
  ) {
    return await this.usuarioCargoServicio.obtenerUsuarioPorCargo(
      idCargo,
      ParamTipoAsignacionCargo.INTERINO,
      estados,
      transaction
    )
  }
}
