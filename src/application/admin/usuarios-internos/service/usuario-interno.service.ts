import {
  Inject,
  Injectable,
  NotFoundException,
  PreconditionFailedException,
} from '@nestjs/common'
import { BaseService } from '../../../../common/base'
import { UsuarioRepository } from '../../../../core/usuario/repository/usuario.repository'
import { EntityManager } from 'typeorm'
import {
  ActualizarUsuarioInternoDto,
  CrearUsuarioInternoDto,
  InfoRol,
} from '../dto'
import { UsuarioService } from '../../../../core/usuario/service/usuario.service'
import { VerificarIdentidadUsuarioDto } from '../../../../core/usuario/dto/verificar-usuario-ciudadania.dto'
import { Messages } from '../../../../common/constants/response-messages'
import {
  IdRolEnum,
  ROLES_DEPENDIENTES_CARGO_TITULAR,
} from '../../../../core/authorization/rol.enum'
import {
  UsuarioGestorCorrespondenciaRepository,
  UsuarioVentanillaRepository,
} from '../repository'
import { UsuarioSecretarioRepository } from '../repository/usuario-secretario.repository'
import {
  UsuarioGestorCorrespondenciaEstado,
  UsuarioSecretarioEstado,
  UsuarioVentanillaEstado,
} from '../constant'
import { UsuarioCargoService } from '../../cargos/service'
import { ComisionUsuarioService } from '../../organismos/service'
import { UtilService } from '../../../../common/lib/util.service'
import { ConfigService } from '@nestjs/config'
import { TemplateEmailService } from '../../../../common/templates/templates-email.service'
import { MensajeriaService } from '../../../../core/external-services/mensajeria/mensajeria.service'
import {
  CrearUsuarioCargoDto,
  EditarUsuarioCargoDto,
  EliminarUsuarioCargoDto,
  FinalizarUsuarioCargoDto,
} from '../dto/crear-usuario-cargo.dto'
import {
  CrearUsuarioComisionDto,
  EditarUsuarioComisionDto,
  EliminarUsuarioComisionDto,
} from '../dto/crear-usuario-comision.dto'
import {
  CrearUsuarioRolDto,
  EliminarUsuarioRolDto,
} from '../dto/crear-usuario-rol'
import { UsuarioExtendidoService } from '../../../../core/usuario/service/usuarioExtendido.service'
import { ConsultaUsuarioInternoService } from './consulta'
import dotenv from 'dotenv'
import { UsuarioEstado } from '../../../../core/usuario/entity/usuario.entity'
import { AsignacionService } from '../../asignaciones/service'
import { ParamTipoAsignacionCargo } from '../../../../common/constants/parametro.enum'
import { ComisionUsuarioEstado } from '../../organismos/constant'
import {
  RespuestaListaUsuariosInternosVentanillaDto,
  RespuestaListarUsuarioVentanillaDto,
} from '../dto/respuesta-usuarios-internos.dto'
import { SegipService } from '../../../../core/external-services/iop/segip/segip.service'
import { UsuarioCargoEstado } from '../../cargos/constant'

dotenv.config()

@Injectable()
export class UsuarioInternoService extends BaseService {
  constructor(
    @Inject(UsuarioRepository)
    private usuarioRepositorio: UsuarioRepository,
    @Inject(UsuarioGestorCorrespondenciaRepository)
    private usuarioGestorCorrespondenciaRepositorio: UsuarioGestorCorrespondenciaRepository,
    @Inject(UsuarioVentanillaRepository)
    private usuarioVentanillaRepositorio: UsuarioVentanillaRepository,
    @Inject(UsuarioSecretarioRepository)
    private usuarioSecretarioRepositorio: UsuarioSecretarioRepository,
    private usuarioServicio: UsuarioService,
    private usuarioExtendidoServicio: UsuarioExtendidoService,
    private consultaUsuarioInternoServicio: ConsultaUsuarioInternoService,
    private usuarioCargoServicio: UsuarioCargoService,
    private comisionUsuarioServicio: ComisionUsuarioService,
    private configService: ConfigService,
    private readonly mensajeriaServicio: MensajeriaService,
    private asignacionServicio: AsignacionService,
    private readonly segipServices: SegipService
  ) {
    super()
  }

  async crearUsuarioInterno(
    usuarioDto: CrearUsuarioInternoDto,
    usuarioAuditoria: string,
    contrastarUsuario = true,
    transaction?: EntityManager
  ) {
    // CREAR AL USUARIO
    const nuevoUsuario = await this.usuarioExtendidoServicio.crearUsuario(
      usuarioDto,
      usuarioAuditoria,
      contrastarUsuario,
      transaction
    )

    return { id: nuevoUsuario.id }
  }

  async crearUsuarioAdministradorEntidad(
    usuarioDto: CrearUsuarioInternoDto,
    usuarioAuditoria: string,
    transaction: EntityManager,
    contrastrarUsuario = true
  ) {
    // CREAR AL USUARIO
    const nuevoUsuario = await this.crearUsuarioInterno(
      usuarioDto,
      usuarioAuditoria,
      contrastrarUsuario,
      transaction
    )

    // LE ASIGNAMOS EL ROL ADMIN DE ENTIDAD
    await this.asignarRolAdminEntidad(
      {
        idUsuario: nuevoUsuario.id,
      },
      usuarioAuditoria,
      transaction
    )

    return { id: nuevoUsuario.id }
  }

  async actualizarUsuarioInterno(
    idUsuario: string,
    datos: ActualizarUsuarioInternoDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const op = async (transaction: EntityManager) => {
      const usuarioExiste =
        await this.usuarioExtendidoServicio.buscarUsuarioInternoPorId(
          idUsuario,
          transaction
        )
      if (!usuarioExiste) {
        throw new PreconditionFailedException(Messages.USER_NOT_FOUND)
      }
      await this.usuarioServicio.actualizarDatos(
        idUsuario,
        {
          persona: {
            nombres: usuarioExiste.persona.nombres || '',
            tipoDocumento: usuarioExiste.persona.tipoDocumento,
            nroDocumento: usuarioExiste.persona.nroDocumento,
            genero: datos.genero,
            telefono: datos.telefono,
          },
          roles: [],
          correoElectronico: datos.correoElectronico,
        },
        usuarioAuditoria,
        transaction
      )
    }
    return transaction
      ? await op(transaction)
      : await this.usuarioRepositorio.runTransaction(op)
  }

  async crearUsuarioCargo(
    datos: CrearUsuarioCargoDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const usuario = await this.usuarioRepositorio.buscarUsuarioRolPorId(
      datos.idUsuario
    )
    if (!usuario) {
      throw new NotFoundException('Usuario no encontrado')
    }

    const perfilEntidad = await this.usuarioRepositorio.PerfilEntidad()
    if (!perfilEntidad) {
      throw new NotFoundException('Entidad no encontrada')
    }

    const sePuedeEnviarCorreoCreacionCuenta =
      !usuario?.usuarioRol || usuario?.usuarioRol.length === 0

    const op = async (transaction: EntityManager) => {
      // LE ASIGNAMOS EL ROL FUNCIONARIO
      await this.asignarRolFuncionario(
        {
          idUsuario: datos.idUsuario,
        },
        usuarioAuditoria,
        transaction
      )

      const nuevoUsuarioCargo =
        await this.usuarioCargoServicio.asignarUsuarioCargo(
          {
            idUsuario: datos.idUsuario,
            idCargo: datos.idCargo,
            tipoAsignacion: datos.tipoAsignacion,
            idDocInterino: datos.idDocInterino,
            fechaInicio: datos.fechaInicio,
            fechaFin: datos.fechaFin,
          },
          usuarioAuditoria,
          transaction
        )

      // CORREO DE CREACIÓN DE CUENTA (FUNCIOANRIO)
      if (sePuedeEnviarCorreoCreacionCuenta) {
        this.enviarCorreoCreacionCuenta(
          {
            correo: usuario?.correoElectronico || '',
            asunto: Messages.ASUNTO_CORREO,
          },
          UtilService.armarNombreCompleto(usuario.persona),
          perfilEntidad.nombre
        )
      }

      return nuevoUsuarioCargo
    }

    return transaction
      ? await op(transaction)
      : await this.usuarioRepositorio.runTransaction(op)
  }

  async editarUsuarioCargo(
    datos: EditarUsuarioCargoDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    await this.usuarioCargoServicio.asignarUsuarioCargo(
      {
        idUsuario: datos.idUsuario,
        idCargo: datos.idCargo,
        tipoAsignacion: datos.tipoAsignacion,
        idDocInterino: datos.idDocInterino,
        fechaInicio: datos.fechaInicio,
        fechaFin: datos.fechaFin,
      },
      usuarioAuditoria,
      transaction
    )
  }

  async eliminarUsuarioCargo(
    datos: EliminarUsuarioCargoDto,
    usuarioAuditoria: string
  ) {
    const usuarioExiste =
      await this.usuarioExtendidoServicio.buscarUsuarioInternoPorId(
        datos.idUsuario
      )
    if (!usuarioExiste) {
      throw new PreconditionFailedException(Messages.USER_NOT_FOUND)
    }

    const cargoEliminar = usuarioExiste.usuarioCargo.find(
      (uCargo) => uCargo.cargo.id === datos.idCargo
    )
    if (!cargoEliminar) {
      throw new PreconditionFailedException(
        'El cargo no se encuentra asignado a este usuario'
      )
    }

    if (cargoEliminar.estado !== UsuarioCargoEstado.PENDIENTE) {
      throw new PreconditionFailedException(
        'El cargo debe encontrarse en estado PENDIENTE'
      )
    }

    const esCargoTitular =
      cargoEliminar.tipoAsignacion === ParamTipoAsignacionCargo.TITULAR

    const op = async (transaction: EntityManager) => {
      if (esCargoTitular) {
        // 1ro ELIMINAR TODAS LAS COMISIONES
        for (const usuarioComision of usuarioExiste.usuarioComision) {
          await this.eliminarUsuarioComision(
            {
              idUsuario: usuarioComision.idUsuario,
              idOrganismo: usuarioComision.idOrganismo,
            },
            usuarioAuditoria,
            transaction
          )
        }
        // 2do REMOVER ROLES
        for (const uRol of usuarioExiste.usuarioRol) {
          if (
            !ROLES_DEPENDIENTES_CARGO_TITULAR.includes(uRol.idRol as IdRolEnum)
          )
            continue

          await this.eliminarAsignacionRol(
            {
              idRol: uRol.idRol,
              idUsuario: uRol.idUsuario,
            },
            usuarioAuditoria,
            transaction
          )
        }
      }

      // 3ro REMOVEMOS LA ASIGNACION
      await this.usuarioCargoServicio.removerAsignacionUsuarioCargo(
        {
          idUsuario: datos.idUsuario,
          idCargo: datos.idCargo,
        },
        usuarioAuditoria,
        transaction
      )

      if (esCargoTitular) {
        // 4to FINALMENTE QUITAMOS EL ROL FUNCIONARIO
        await this.usuarioExtendidoServicio.inactivarUsuarioRol(
          {
            idUsuario: datos.idUsuario,
            idRol: IdRolEnum.FUNCIONARIO,
          },
          usuarioAuditoria,
          transaction
        )
      }
    }

    return await this.usuarioRepositorio.runTransaction(op)
  }

  async finalizarUsuarioCargo(
    datos: FinalizarUsuarioCargoDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const op = async (transaction: EntityManager) => {
      const usuarioExiste =
        await this.usuarioExtendidoServicio.buscarUsuarioInternoPorId(
          datos.idUsuario,
          transaction
        )
      if (!usuarioExiste) {
        throw new PreconditionFailedException(Messages.USER_NOT_FOUND)
      }

      const cargoFinalizar = usuarioExiste.usuarioCargo.find(
        (uCargo) => uCargo.cargo.id === datos.idCargo
      )
      if (!cargoFinalizar) {
        throw new PreconditionFailedException(
          'El cargo no se encuentra asignado a este usuario'
        )
      }

      if (cargoFinalizar.estado !== UsuarioCargoEstado.ACTIVO) {
        throw new PreconditionFailedException(
          'El cargo debe encontrarse en estado ACTIVO'
        )
      }

      const esCargoTitular =
        cargoFinalizar.tipoAsignacion === ParamTipoAsignacionCargo.TITULAR

      if (esCargoTitular && usuarioExiste.usuarioCargo.length > 1) {
        throw new PreconditionFailedException(
          'Para poder finalizar el cargo TITULAR del usuario primero debe finalizar los cargos interinos del mismo.'
        )
      }

      const { tienePendientes, tareaPendiente } =
        await this.asignacionServicio.tieneTareasPendientes(
          usuarioExiste.id,
          cargoFinalizar.cargo.id,
          transaction
        )

      if (tienePendientes && tareaPendiente) {
        throw new PreconditionFailedException(
          `No podemos finalizar las funciones del cargo del usuario. ${tareaPendiente}`
        )
      }

      if (esCargoTitular) {
        // 1ro FINALIZAMOS TODAS LAS COMISIONES ACTIVAS
        for (const usuarioComision of usuarioExiste.usuarioComision) {
          if (usuarioComision.estado === ComisionUsuarioEstado.ACTIVO) {
            await this.finalizarUsuarioComision(
              {
                idUsuario: usuarioComision.idUsuario,
                idOrganismo: usuarioComision.idOrganismo,
              },
              usuarioAuditoria,
              transaction
            )
          }
        }

        // 2do REMOVER ROLES
        for (const uRol of usuarioExiste.usuarioRol) {
          if (
            !ROLES_DEPENDIENTES_CARGO_TITULAR.includes(uRol.idRol as IdRolEnum)
          )
            continue

          await this.eliminarAsignacionRol(
            {
              idRol: uRol.idRol,
              idUsuario: uRol.idUsuario,
            },
            usuarioAuditoria,
            transaction
          )
        }
      }

      // 3ro REMOVEMOS LA ASIGNACION
      await this.usuarioCargoServicio.finalizarAsignacion(
        {
          idUsuario: datos.idUsuario,
          idCargo: datos.idCargo,
        },
        'MANUAL',
        usuarioAuditoria,
        transaction
      )

      if (esCargoTitular) {
        // 4to FINALMENTE QUITAMOS EL ROL FUNCIONARIO
        await this.usuarioExtendidoServicio.inactivarUsuarioRol(
          {
            idUsuario: datos.idUsuario,
            idRol: IdRolEnum.FUNCIONARIO,
          },
          usuarioAuditoria,
          transaction
        )
      }
    }

    return transaction
      ? await op(transaction)
      : await this.usuarioRepositorio.runTransaction(op)
  }

  async crearUsuarioComision(
    datos: CrearUsuarioComisionDto,
    usuarioAuditoria: string
  ) {
    return await this.comisionUsuarioServicio.asignarUsuarioComision(
      {
        idUsuario: datos.idUsuario,
        idOrganismo: datos.idOrganismo,
        fechaInicio: datos.fechaInicio,
        fechaFin: datos.fechaFin,
      },
      usuarioAuditoria
    )
  }

  async editarUsuarioComision(
    idUsuario: string,
    datos: EditarUsuarioComisionDto,
    usuarioAuditoria: string
  ) {
    await this.comisionUsuarioServicio.asignarUsuarioComision(
      {
        idUsuario,
        idOrganismo: datos.idOrganismo,
        fechaInicio: datos.fechaInicio,
        fechaFin: datos.fechaFin,
      },
      usuarioAuditoria
    )
  }

  async eliminarUsuarioComision(
    datos: EliminarUsuarioComisionDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    await this.comisionUsuarioServicio.removerAsignacionUsuarioComision(
      {
        idUsuario: datos.idUsuario,
        idOrganismo: datos.idOrganismo,
      },
      usuarioAuditoria,
      transaction
    )
  }

  async finalizarUsuarioComision(
    datos: EliminarUsuarioComisionDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    await this.comisionUsuarioServicio.finalizarAsignacion(
      {
        idUsuario: datos.idUsuario,
        idOrganismo: datos.idOrganismo,
      },
      usuarioAuditoria,
      transaction
    )
  }

  async asignarRol(
    datos: CrearUsuarioRolDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const usuario = await this.usuarioRepositorio.buscarUsuarioRolPorId(
      datos.idUsuario,
      transaction
    )
    if (!usuario) {
      throw new NotFoundException('Usuario no encontrado')
    }

    const perfilEntidad =
      await this.usuarioRepositorio.PerfilEntidad(transaction)

    if (!perfilEntidad) {
      throw new NotFoundException('Entidad no encontrada')
    }

    const sePuedeEnviarCorreoCreacionCuenta =
      !usuario?.usuarioRol || usuario?.usuarioRol.length === 0

    const op = async (transaction: EntityManager) => {
      if (datos.idRol === IdRolEnum.ADMINISTRADOR_ENTIDAD) {
        await this.asignarRolAdminEntidad(
          { idUsuario: datos.idUsuario },
          usuarioAuditoria,
          transaction
        )
      }
      //
      else if (datos.idRol === IdRolEnum.ADMINISTRADOR_CONTACTOS) {
        await this.asignarRolAdminContactos(
          { idUsuario: datos.idUsuario },
          usuarioAuditoria,
          transaction
        )
      }
      //
      else if (datos.idRol === IdRolEnum.SECRETARIO) {
        if (!datos.idCargo) {
          throw new PreconditionFailedException('Debe elegir un cargo')
        }
        await this.asignarRolSecretario(
          {
            idUsuario: datos.idUsuario,
            idCargo: datos.idCargo,
          },
          usuarioAuditoria,
          transaction
        )
      }
      //
      else if (datos.idRol === IdRolEnum.VENTANILLA) {
        if (!datos.idVentanilla) {
          throw new PreconditionFailedException('Debe elegir una ventanilla')
        }
        await this.asignarRolVentanilla(
          {
            idUsuario: datos.idUsuario,
            idVentanilla: datos.idVentanilla,
          },
          usuarioAuditoria,
          transaction
        )
      }
      //
      else if (datos.idRol === IdRolEnum.GESTOR_CORRESPONDENCIA) {
        if (!datos.idGestor) {
          throw new PreconditionFailedException('Debe elegir un gestor')
        }
        await this.asignarRolGestorCorrespondencia(
          {
            idUsuario: datos.idUsuario,
            idGestorCorrespondencia: datos.idGestor,
          },
          IdRolEnum.GESTOR_CORRESPONDENCIA,
          usuarioAuditoria,
          transaction
        )
      } else if (datos.idRol === IdRolEnum.GESTOR_SALIDA) {
        if (!datos.idGestor) {
          throw new PreconditionFailedException('Debe elegir un gestor')
        }
        await this.asignarRolGestorSalida(
          {
            idUsuario: datos.idUsuario,
            idGestorCorrespondencia: datos.idGestor,
          },
          usuarioAuditoria,
          transaction
        )
      }
      //
      else if (datos.idRol === IdRolEnum.CIUDADANO) {
        await this.asignarRolCiudadano(
          { idUsuario: datos.idUsuario },
          usuarioAuditoria,
          transaction
        )
      }
      //
      else if (datos.idRol === IdRolEnum.ENTIDAD_PUBLICA) {
        if (!UtilService.modoPruebaActivado()) {
          throw new PreconditionFailedException(
            'Esta opción solo esta disponible para el modo de pruebas (DEMO habilitado)'
          )
        }
        await this.usuarioExtendidoServicio.activarUsuarioRol(
          {
            idUsuario: datos.idUsuario,
            idRol: datos.idRol,
          },
          usuarioAuditoria,
          transaction
        )
      }
      //
      else {
        throw new PreconditionFailedException(
          `NO se reconoce el rol (id=${datos.idRol}) no puede ser asignado.`
        )
      }

      // CORREO DE CREACIÓN DE CUENTA
      if (sePuedeEnviarCorreoCreacionCuenta) {
        this.enviarCorreoCreacionCuenta(
          {
            correo: usuario?.correoElectronico || '',
            asunto: Messages.ASUNTO_CORREO,
          },
          UtilService.armarNombreCompleto(usuario.persona),
          perfilEntidad.nombre
        )
      }
    }

    return transaction
      ? await op(transaction)
      : await this.usuarioRepositorio.runTransaction(op)
  }

  async activarRolCiudadano(usuarioAuditoria: string) {
    const op = async (transaction: EntityManager) => {
      return await this.asignarRol(
        {
          idRol: IdRolEnum.CIUDADANO,
          idUsuario: usuarioAuditoria,
        },
        usuarioAuditoria,
        transaction
      )
    }
    return await this.usuarioRepositorio.runTransaction(op)
  }

  async eliminarAsignacionRol(
    datos: EliminarUsuarioRolDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const op = async (transaction: EntityManager) => {
      const usuarioExiste =
        await this.usuarioExtendidoServicio.buscarUsuarioInternoPorId(
          datos.idUsuario,
          transaction
        )
      if (!usuarioExiste) {
        throw new PreconditionFailedException(Messages.USER_NOT_FOUND)
      }

      // No puedes eliminar el rol ADMIN_ENTIDAD de tu propia cuenta
      if (
        datos.idRol === IdRolEnum.ADMINISTRADOR_ENTIDAD &&
        usuarioExiste.id === usuarioAuditoria
      ) {
        throw new PreconditionFailedException(
          Messages.EXCEPTION_OWN_ACCOUNT_ACTION
        )
      }

      for (const uRol of usuarioExiste.usuarioRol) {
        if (uRol.idRol !== datos.idRol) continue

        if (uRol.idRol === IdRolEnum.ADMINISTRADOR_ENTIDAD) {
          await this.eliminarAsignacionRolAdminEntidad(
            { idUsuario: uRol.idUsuario },
            usuarioAuditoria,
            transaction
          )
        }

        if (uRol.idRol === IdRolEnum.ADMINISTRADOR_CONTACTOS) {
          await this.eliminarAsignacionRolAdminContactos(
            { idUsuario: uRol.idUsuario },
            usuarioAuditoria,
            transaction
          )
        }

        if (uRol.idRol === IdRolEnum.SECRETARIO) {
          for (const uSecretario of usuarioExiste.usuarioSecretario) {
            await this.eliminarAsignacionRolSecretario(
              {
                idUsuario: uRol.idUsuario,
                idCargo: uSecretario.cargoSecretario.id,
              },
              usuarioAuditoria,
              transaction
            )
          }
        }

        if (uRol.idRol === IdRolEnum.VENTANILLA) {
          for (const uVentanilla of usuarioExiste.usuarioVentanillaList) {
            await this.eliminarAsignacionRolVentanilla(
              {
                idUsuario: uRol.idUsuario,
                idVentanilla: uVentanilla.ventanilla.id,
              },
              usuarioAuditoria,
              transaction
            )
          }
        }

        if (uRol.idRol === IdRolEnum.GESTOR_CORRESPONDENCIA) {
          for (const uGestor of usuarioExiste.usuarioGestorList) {
            if (uGestor.gestorCorrespondencia.gestorSalida) continue
            await this.eliminarAsignacionRolGestorCorrespondencia(
              {
                idUsuario: uRol.idUsuario,
                idGestorCorrespondencia: uGestor.gestorCorrespondencia.id,
              },
              usuarioAuditoria,
              transaction
            )
          }
        }
        if (uRol.idRol === IdRolEnum.GESTOR_SALIDA) {
          for (const uGestor of usuarioExiste.usuarioGestorList) {
            if (!uGestor.gestorCorrespondencia.gestorSalida) continue
            await this.eliminarAsignacionRolGestorSalida(
              {
                idUsuario: uRol.idUsuario,
                idGestorCorrespondencia: uGestor.gestorCorrespondencia.id,
              },
              usuarioAuditoria,
              transaction
            )
          }
        }
      }
    }

    return transaction
      ? await op(transaction)
      : await this.usuarioRepositorio.runTransaction(op)
  }

  async activarUsuario(
    idUsuario: string,
    justificacion: string,
    usuarioAuditoria: string
  ) {
    const op = async (transaction: EntityManager) => {
      await this.usuarioExtendidoServicio.Justificacion(
        { idUsuario },
        justificacion,
        UsuarioEstado.ACTIVE,
        usuarioAuditoria,
        transaction
      )
      // SOLO DEVUELVE EL ACCESO AL SISTEMA
      await this.usuarioExtendidoServicio.activarUsuario(
        { idUsuario, justificacion },
        usuarioAuditoria,
        transaction
      )
    }
    return await this.usuarioRepositorio.runTransaction(op)
  }

  async inactivarUsuario(
    idUsuario: string,
    justificacion: string,
    usuarioAuditoria: string
  ) {
    // VALIDACIONES
    if (idUsuario === usuarioAuditoria) {
      throw new PreconditionFailedException(
        'No puede inactivar su propia cuenta'
      )
    }
    const op = async (transaction: EntityManager) => {
      // OPERACIONES
      await this.usuarioExtendidoServicio.Justificacion(
        { idUsuario },
        justificacion,
        UsuarioEstado.INACTIVE,
        usuarioAuditoria,
        transaction
      )
      // SOLO QUITA EL ACCESO AL SISTEMA
      await this.usuarioExtendidoServicio.inactivarUsuario(
        { idUsuario, justificacion },
        usuarioAuditoria,
        transaction
      )
    }
    return await this.usuarioRepositorio.runTransaction(op)
  }

  async verificarIdentidad(usuarioDto: VerificarIdentidadUsuarioDto) {
    const contrastaSegip = await this.segipServices.contrastar({
      nroDocumento: usuarioDto.nroDocumento,
      nombres: usuarioDto.nombres,

      primerApellido: usuarioDto.primerApellido,
      segundoApellido: usuarioDto.segundoApellido,
      fechaNacimiento: usuarioDto.fechaNacimiento as Date,
      tipoDocumento: usuarioDto.tipoDocumento,
    })
    if (!contrastaSegip?.finalizado) {
      throw new PreconditionFailedException(contrastaSegip.mensaje)
    }

    return await this.usuarioExtendidoServicio.verificarUsuarioCiudadania(
      usuarioDto
    )
  }

  async inactivarUsuariosGestorCorrespondencia(
    idRegionalActiva: string,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    // obtenemos la lista de todos los usuarios que no pertenece a la regional activa
    const usuariosGestorCorrespondencia =
      await this.usuarioGestorCorrespondenciaRepositorio.buscarUsuariosPorGestorCorrespondencia(
        idRegionalActiva,
        true,
        transaction
      )

    // actualizamos el estado de todos los usuarios a inactivo
    for (const usuarioGestor of usuariosGestorCorrespondencia) {
      await this.usuarioGestorCorrespondenciaRepositorio.actualizarEstadoUsuarioGestorCorrespondencia(
        usuarioGestor.id,
        UsuarioGestorCorrespondenciaEstado.INACTIVO,
        usuarioAuditoria,
        transaction
      )
    }

    // eliminamos de sus roles de gestor de correspondencia
    const usuariosId = usuariosGestorCorrespondencia.map(
      (usuario) => usuario.idUsuario
    )
    await this.usuarioExtendidoServicio.inactivarRolUsuariosLote(
      usuariosId,
      IdRolEnum.GESTOR_CORRESPONDENCIA,
      usuarioAuditoria,
      transaction
    )

    return { usuariosId }
  }

  async darBajaUsuario(
    idUsuario: string,
    justificacion: string,
    usuarioAuditoria: string
  ) {
    // VALIDACIONES
    if (idUsuario === usuarioAuditoria) {
      throw new PreconditionFailedException(
        'No puede dar de baja su propia cuenta'
      )
    }

    // OPERACIONES
    const op = async (transaction: EntityManager) => {
      const infoUsuario =
        await this.consultaUsuarioInternoServicio.buscarUsuarioInternoPorId(
          idUsuario,
          transaction
        )

      for (const infoCargo of infoUsuario.cargos) {
        await this.finalizarUsuarioCargo(
          {
            idCargo: infoCargo.idCargo,
            idUsuario: idUsuario,
          },
          usuarioAuditoria,
          transaction
        )
      }

      for (const infoRol of infoUsuario.roles) {
        if (infoRol.idRol === IdRolEnum.CIUDADANO) continue
        await this.darBajaRol(
          infoUsuario.id,
          infoRol,
          usuarioAuditoria,
          transaction
        )
      }

      await this.usuarioExtendidoServicio.Justificacion(
        { idUsuario },
        justificacion,
        UsuarioEstado.BAJA,
        usuarioAuditoria,
        transaction
      )

      // SE LE QUITA EL ACCESO AL SISTEMA Y DESAPARECE DE LA LISTA DE USUARIOS
      await this.usuarioExtendidoServicio.darBajaUsuario(
        { idUsuario, justificacion },
        usuarioAuditoria,
        transaction
      )
    }

    return await this.usuarioRepositorio.runTransaction(op)
  }

  async obtenerTotalUsuariosActivos() {
    return await this.usuarioExtendidoServicio.obtenerTotalUsuariosActivos()
  }

  private async darBajaRol(
    idUsuario: string,
    infoRol: InfoRol,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    if (infoRol.idRol === IdRolEnum.FUNCIONARIO) {
      // Validación adicional
    }
    if (infoRol.idRol === IdRolEnum.SECRETARIO) {
      // Validación adicional
    }
    if (infoRol.idRol === IdRolEnum.ADMINISTRADOR_ENTIDAD) {
      const existeOtroAdminActivo =
        await this.usuarioRepositorio.buscarUsuarioAdmin(idUsuario)
      if (!existeOtroAdminActivo) {
        throw new PreconditionFailedException(
          'Debe existir al menos un usuario Administrador de Entidad Activo'
        )
      }
    }
    if (infoRol.idRol === IdRolEnum.ADMINISTRADOR_CONTACTOS) {
      // Validación adicional
    }
    if (
      infoRol.idRol === IdRolEnum.GESTOR_CORRESPONDENCIA &&
      infoRol.idGestor
    ) {
      const tienePendientes = false
      if (tienePendientes) {
        throw new PreconditionFailedException(
          'El usuario tiene tareas pendientes con rol Gestor de Correspondencia'
        )
      }
      const asignacion =
        await this.usuarioGestorCorrespondenciaRepositorio.buscarAsignacionUsuarioGestorCorrespondencia(
          idUsuario,
          infoRol.idGestor,
          transaction
        )
      if (
        asignacion &&
        asignacion.estado !== UsuarioGestorCorrespondenciaEstado.INACTIVO
      ) {
        await this.usuarioGestorCorrespondenciaRepositorio.inactivarUsuarioGestorCorrespondencia(
          asignacion.id,
          usuarioAuditoria,
          transaction
        )
      }
    }
    if (infoRol.idRol === IdRolEnum.VENTANILLA && infoRol.idVentanilla) {
      const tienePendientes = false
      if (tienePendientes) {
        throw new PreconditionFailedException(
          'El usuario tiene tareas pendientes con rol Ventanilla'
        )
      }
      const asignacion =
        await this.usuarioVentanillaRepositorio.buscarAsignacionUsuarioVentanilla(
          idUsuario,
          infoRol.idVentanilla,
          transaction
        )
      if (
        asignacion &&
        asignacion.estado !== UsuarioVentanillaEstado.INACTIVO
      ) {
        await this.usuarioVentanillaRepositorio.inactivarUsuarioVentanilla(
          asignacion.id,
          usuarioAuditoria,
          transaction
        )
      }
    }
    if (infoRol.idRol === IdRolEnum.SECRETARIO && infoRol.idCargo) {
      const tienePendientes = false
      if (tienePendientes) {
        throw new PreconditionFailedException(
          'El usuario tiene tareas pendientes con rol Secretario'
        )
      }
      const asignacion =
        await this.usuarioSecretarioRepositorio.buscarAsignacionUsuarioSecretario(
          idUsuario,
          infoRol.idCargo,
          transaction
        )
      if (
        asignacion &&
        asignacion.estado !== UsuarioSecretarioEstado.INACTIVO
      ) {
        await this.usuarioSecretarioRepositorio.inactivarUsuarioSecretario(
          asignacion.id,
          usuarioAuditoria,
          transaction
        )
      }
    }

    // FINALMENTE DESACTIVAMOS AL USUARIO_ROL
    if (infoRol.idRol !== IdRolEnum.CIUDADANO) {
      await this.usuarioExtendidoServicio.inactivarUsuarioRol(
        { idUsuario, idRol: infoRol.idRol },
        usuarioAuditoria,
        transaction
      )
    }
  }

  private enviarCorreoCreacionCuenta(
    datosCorreo: { correo: string; asunto: Messages },
    nombre: string,
    entidad: string
  ) {
    let template: string | null = null

    try {
      const url = this.configService.get(`URL_FRONTEND`)
      template = TemplateEmailService.armarPlantillaCreacionCuenta(
        url,
        nombre,
        entidad
      )
    } catch (err) {
      this.logger.error(err)
    }

    if (template) {
      this.mensajeriaServicio
        .sendEmail(
          datosCorreo.correo,
          datosCorreo.asunto,
          template,
          `${entidad} ${process.env.MSJ_DE}`
        )
        .then(() => {
          // consulta completada
        })
        .catch(() => {
          // consulta completada
        })
    }
  }

  private async asignarRolAdminEntidad(
    datos: {
      idUsuario: string
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    await this.usuarioExtendidoServicio.activarUsuarioRol(
      {
        idUsuario: datos.idUsuario,
        idRol: IdRolEnum.ADMINISTRADOR_ENTIDAD,
      },
      usuarioAuditoria,
      transaction
    )
  }

  private async asignarRolAdminContactos(
    datos: {
      idUsuario: string
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    await this.usuarioExtendidoServicio.activarUsuarioRol(
      {
        idUsuario: datos.idUsuario,
        idRol: IdRolEnum.ADMINISTRADOR_CONTACTOS,
      },
      usuarioAuditoria,
      transaction
    )
  }

  private async asignarRolCiudadano(
    datos: {
      idUsuario: string
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    await this.usuarioExtendidoServicio.activarUsuarioRol(
      {
        idUsuario: datos.idUsuario,
        idRol: IdRolEnum.CIUDADANO,
      },
      usuarioAuditoria,
      transaction
    )
  }

  private async asignarRolFuncionario(
    datos: {
      idUsuario: string
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    await this.usuarioExtendidoServicio.activarUsuarioRol(
      { idUsuario: datos.idUsuario, idRol: IdRolEnum.FUNCIONARIO },
      usuarioAuditoria,
      transaction
    )
  }

  private async asignarRolSecretario(
    datos: {
      idUsuario: string
      idCargo: string
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    await this.asignacionServicio.verificaAsignacionSecretario(
      datos.idUsuario,
      datos.idCargo,
      transaction
    )
    await this.usuarioExtendidoServicio.activarUsuarioRol(
      {
        idUsuario: datos.idUsuario,
        idRol: IdRolEnum.SECRETARIO,
      },
      usuarioAuditoria,
      transaction
    )
    const asignacionExistente =
      await this.usuarioSecretarioRepositorio.buscarAsignacionUsuarioSecretario(
        datos.idUsuario,
        datos.idCargo,
        transaction
      )

    if (asignacionExistente) {
      if (asignacionExistente.estado !== UsuarioSecretarioEstado.ACTIVO) {
        await this.usuarioSecretarioRepositorio.activarUsuarioSecretario(
          asignacionExistente.id,
          usuarioAuditoria,
          transaction
        )
      }
      return
    }

    await this.usuarioSecretarioRepositorio.crear(
      {
        idUsuario: datos.idUsuario,
        idCargo: datos.idCargo,
        permisos: {
          bandejas: [
            {
              modulo: 'hoja-ruta',
              tab: null,
              acceso: true,
            },
          ],
          hojaRuta: {
            revisar: true,
            derivar: true,
            seguimiento: true,
            cerrar: true,
            eliminar: true,
          },
          documento: {
            crear: true,
            enviar: true,
            seguimiento: true,
            ver: true,
          },
        },
      },
      usuarioAuditoria,
      transaction
    )
  }

  private async asignarRolVentanilla(
    datos: {
      idUsuario: string
      idVentanilla: string
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    await this.asignacionServicio.verificaAsignacionVentanilla(
      datos.idUsuario,
      datos.idVentanilla,
      transaction
    )
    await this.usuarioExtendidoServicio.activarUsuarioRol(
      {
        idUsuario: datos.idUsuario,
        idRol: IdRolEnum.VENTANILLA,
      },
      usuarioAuditoria,
      transaction
    )
    const asignacionExistente =
      await this.usuarioVentanillaRepositorio.buscarAsignacionUsuarioVentanilla(
        datos.idUsuario,
        datos.idVentanilla,
        transaction
      )

    if (asignacionExistente) {
      if (asignacionExistente.estado !== UsuarioVentanillaEstado.ACTIVO) {
        await this.usuarioVentanillaRepositorio.activarUsuarioVentanilla(
          asignacionExistente.id,
          usuarioAuditoria,
          transaction
        )
      }
      return
    }

    await this.usuarioVentanillaRepositorio.crear(
      {
        idUsuario: datos.idUsuario,
        idVentanilla: datos.idVentanilla,
      },
      usuarioAuditoria,
      transaction
    )
  }

  private async asignarRolGestorSalida(
    datos: {
      idUsuario: string
      idGestorCorrespondencia: string
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    await this.asignacionServicio.verificaAsignacionGestor(
      datos.idUsuario,
      datos.idGestorCorrespondencia,
      transaction
    )
    await this.usuarioExtendidoServicio.activarUsuarioRol(
      {
        idUsuario: datos.idUsuario,
        idRol: IdRolEnum.GESTOR_SALIDA,
      },
      usuarioAuditoria,
      transaction
    )
    const asignacionExistente =
      await this.usuarioGestorCorrespondenciaRepositorio.buscarAsignacionUsuarioGestorCorrespondencia(
        datos.idUsuario,
        datos.idGestorCorrespondencia,
        transaction
      )

    if (asignacionExistente) {
      if (
        asignacionExistente.estado !== UsuarioGestorCorrespondenciaEstado.ACTIVO
      ) {
        await this.usuarioGestorCorrespondenciaRepositorio.activarUsuarioGestorCorrespondencia(
          asignacionExistente.id,
          usuarioAuditoria,
          transaction
        )
      }
      return
    }

    await this.usuarioGestorCorrespondenciaRepositorio.crear(
      {
        idUsuario: datos.idUsuario,
        idGestorCorrespondencia: datos.idGestorCorrespondencia,
      },
      usuarioAuditoria,
      transaction
    )
  }

  private async asignarRolGestorCorrespondencia(
    datos: {
      idUsuario: string
      idGestorCorrespondencia: string
    },
    idRol: IdRolEnum,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    await this.asignacionServicio.verificaAsignacionGestor(
      datos.idUsuario,
      datos.idGestorCorrespondencia,
      transaction
    )
    await this.usuarioExtendidoServicio.activarUsuarioRol(
      {
        idUsuario: datos.idUsuario,
        idRol: idRol,
      },
      usuarioAuditoria,
      transaction
    )
    const asignacionExistente =
      await this.usuarioGestorCorrespondenciaRepositorio.buscarAsignacionUsuarioGestorCorrespondencia(
        datos.idUsuario,
        datos.idGestorCorrespondencia,
        transaction
      )

    if (asignacionExistente) {
      if (
        asignacionExistente.estado !== UsuarioGestorCorrespondenciaEstado.ACTIVO
      ) {
        await this.usuarioGestorCorrespondenciaRepositorio.activarUsuarioGestorCorrespondencia(
          asignacionExistente.id,
          usuarioAuditoria,
          transaction
        )
      }
      return
    }

    await this.usuarioGestorCorrespondenciaRepositorio.crear(
      {
        idUsuario: datos.idUsuario,
        idGestorCorrespondencia: datos.idGestorCorrespondencia,
      },
      usuarioAuditoria,
      transaction
    )
  }

  private async eliminarAsignacionRolAdminEntidad(
    datos: {
      idUsuario: string
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const totalAdminList =
      await this.consultaUsuarioInternoServicio.contarUsuariosActivosPorRol(
        IdRolEnum.ADMINISTRADOR_ENTIDAD,
        datos.idUsuario,
        transaction
      )

    if (totalAdminList < 1) {
      throw new PreconditionFailedException(
        'Debe existir al menos un usuario Administrador de entidad ACTIVO'
      )
    }

    await this.usuarioExtendidoServicio.inactivarUsuarioRol(
      {
        idUsuario: datos.idUsuario,
        idRol: IdRolEnum.ADMINISTRADOR_ENTIDAD,
      },
      usuarioAuditoria,
      transaction
    )
  }

  private async eliminarAsignacionRolAdminContactos(
    datos: {
      idUsuario: string
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    await this.usuarioExtendidoServicio.inactivarUsuarioRol(
      {
        idUsuario: datos.idUsuario,
        idRol: IdRolEnum.ADMINISTRADOR_CONTACTOS,
      },
      usuarioAuditoria,
      transaction
    )
  }

  private async eliminarAsignacionRolSecretario(
    datos: {
      idUsuario: string
      idCargo: string
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const asignacionExistente =
      await this.usuarioSecretarioRepositorio.buscarAsignacionUsuarioSecretario(
        datos.idUsuario,
        datos.idCargo,
        transaction
      )

    if (!asignacionExistente) {
      throw new NotFoundException('No existe la asignación usuario secretario')
    }

    await this.usuarioSecretarioRepositorio.inactivarUsuarioSecretario(
      asignacionExistente.id,
      usuarioAuditoria,
      transaction
    )

    const asignacionesRestantes =
      await this.usuarioSecretarioRepositorio.buscarPorIdUsuario(
        asignacionExistente.idUsuario,
        transaction
      )

    const tieneOtrasAsignaciones = asignacionesRestantes.some(
      (asig) => asig.estado === UsuarioSecretarioEstado.ACTIVO
    )

    if (!tieneOtrasAsignaciones) {
      await this.usuarioExtendidoServicio.inactivarUsuarioRol(
        {
          idUsuario: datos.idUsuario,
          idRol: IdRolEnum.SECRETARIO,
        },
        usuarioAuditoria,
        transaction
      )
    }
  }

  private async eliminarAsignacionRolVentanilla(
    datos: {
      idUsuario: string
      idVentanilla: string
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const asignacionExistente =
      await this.usuarioVentanillaRepositorio.buscarAsignacionUsuarioVentanilla(
        datos.idUsuario,
        datos.idVentanilla,
        transaction
      )

    if (!asignacionExistente) {
      throw new NotFoundException('No existe la asignación usuario ventanilla')
    }

    await this.usuarioVentanillaRepositorio.inactivarUsuarioVentanilla(
      asignacionExistente.id,
      usuarioAuditoria,
      transaction
    )

    const asignacionesRestantes =
      await this.usuarioVentanillaRepositorio.buscarPorIdUsuario(
        asignacionExistente.idUsuario,
        transaction
      )

    const tieneOtrasAsignaciones = asignacionesRestantes.some(
      (asig) => asig.estado === UsuarioVentanillaEstado.ACTIVO
    )

    if (!tieneOtrasAsignaciones) {
      await this.usuarioExtendidoServicio.inactivarUsuarioRol(
        {
          idUsuario: datos.idUsuario,
          idRol: IdRolEnum.VENTANILLA,
        },
        usuarioAuditoria,
        transaction
      )
    }
  }

  private async eliminarAsignacionRolGestorCorrespondencia(
    datos: {
      idUsuario: string
      idGestorCorrespondencia: string
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const asignacionExistente =
      await this.usuarioGestorCorrespondenciaRepositorio.buscarAsignacionUsuarioGestorCorrespondencia(
        datos.idUsuario,
        datos.idGestorCorrespondencia,
        transaction
      )

    if (!asignacionExistente) {
      throw new Error('No existe la asignación usuario ventanilla')
    }

    await this.usuarioGestorCorrespondenciaRepositorio.inactivarUsuarioGestorCorrespondencia(
      asignacionExistente.id,
      usuarioAuditoria,
      transaction
    )

    const asignacionesRestantes =
      await this.usuarioGestorCorrespondenciaRepositorio.buscarPorIdUsuario(
        asignacionExistente.idUsuario,
        transaction
      )

    const tieneOtrasAsignaciones = asignacionesRestantes.some(
      (asig) =>
        asig.estado === UsuarioGestorCorrespondenciaEstado.ACTIVO &&
        !asig.gestorCorrespondencia.gestorSalida
    )

    if (!tieneOtrasAsignaciones) {
      await this.usuarioExtendidoServicio.inactivarUsuarioRol(
        {
          idUsuario: datos.idUsuario,
          idRol: IdRolEnum.GESTOR_CORRESPONDENCIA,
        },
        usuarioAuditoria,
        transaction
      )
    }
  }

  private async eliminarAsignacionRolGestorSalida(
    datos: {
      idUsuario: string
      idGestorCorrespondencia: string
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const asignacionExistente =
      await this.usuarioGestorCorrespondenciaRepositorio.buscarAsignacionUsuarioGestorCorrespondencia(
        datos.idUsuario,
        datos.idGestorCorrespondencia,
        transaction
      )

    if (!asignacionExistente) {
      throw new Error('No existe la asignación usuario ventanilla')
    }

    await this.usuarioGestorCorrespondenciaRepositorio.inactivarUsuarioGestorCorrespondencia(
      asignacionExistente.id,
      usuarioAuditoria,
      transaction
    )

    const asignacionesRestantes =
      await this.usuarioGestorCorrespondenciaRepositorio.buscarPorIdUsuario(
        asignacionExistente.idUsuario,
        transaction
      )

    const tieneOtrasAsignaciones = asignacionesRestantes.some(
      (asig) =>
        asig.estado === UsuarioGestorCorrespondenciaEstado.ACTIVO &&
        asig.gestorCorrespondencia.gestorSalida
    )

    if (!tieneOtrasAsignaciones) {
      await this.usuarioExtendidoServicio.inactivarUsuarioRol(
        {
          idUsuario: datos.idUsuario,
          idRol: IdRolEnum.GESTOR_SALIDA,
        },
        usuarioAuditoria,
        transaction
      )
    }
  }

  async buscarUsuarioRolPorId(idUsuario: string, transaction?: EntityManager) {
    return await this.usuarioRepositorio.buscarUsuarioRolPorId(
      idUsuario,
      transaction
    )
  }

  async buscarUsuarioVentanilla(
    idVentanilla: string,
    paginacionQueryDto: RespuestaListarUsuarioVentanillaDto
  ) {
    const [rows, count] =
      await this.usuarioRepositorio.listarUsuariosVentanilla(
        idVentanilla,
        paginacionQueryDto
      )

    const listaPaginada: RespuestaListaUsuariosInternosVentanillaDto[] = []

    for (const row of rows) {
      const usuarioVentanilla: RespuestaListaUsuariosInternosVentanillaDto = {
        id: row.id,
        estado: row.estado,
        nombre: `${row.persona.nombres} ${row.persona.primerApellido} ${row.persona.segundoApellido}`,
        idVentanilla: row.usuarioVentanillaList[0].idVentanilla,
      }
      listaPaginada.push(usuarioVentanilla)
    }
    return { filas: listaPaginada, total: count }
  }
}
