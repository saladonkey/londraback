import {
  Inject,
  Injectable,
  NotFoundException,
  PreconditionFailedException,
  UnauthorizedException,
} from '@nestjs/common'
import { UsuarioRepository } from '../repository/usuario.repository'
import { TextService } from '../../../common/lib/text.service'
import { Messages } from '../../../common/constants/response-messages'
import { FiltrosUsuarioDto } from '../dto/filtros-usuario.dto'
import { EntityManager } from 'typeorm'
import { PersonaRepository } from '../repository/persona.repository'
import { CiudadaniaService } from '../../external-services/ciudadania/ciudadania.service'
import { VerificarIdentidadUsuarioDto } from '../dto/verificar-usuario-ciudadania.dto'
import { BaseService } from '../../../common/base'
import { EntidadInfoRepository } from '../repository/entidad-info.repository'
import { UsuarioExtendidoRepository } from '../repository/usuarioExtendidio.repository'
import { UsuarioRolEstado } from '../../authorization/entity/usuario-rol.entity'
import { UsuarioEstado } from '../entity/usuario.entity'
import { ParticipanteAuditoria } from '../../../common/dto/abstract-controller.dto'
import {
  ParamTipoAsignacionCargo,
  ParamTipoCargo,
  ParamTipoParticipanteHR,
} from '../../../common/constants/parametro.enum'
import { IdRolEnum } from '../../authorization/rol.enum'
import { VerificaAccesoRepository } from '../repository/verifica-acceso.repository'
import { DestinatarioItem } from '../../../application/admin/transferencias/constant'
import { UsuarioTransferenciaRepository } from '../repository/usuario-transferencia.repository'
import { FiltroListaDestinatariosDto } from '../../../application/admin/transferencias/dto'
import { UsuarioCargoRepository } from '../../../application/admin/cargos/repository'
import { UtilService } from '../../../common/lib/util.service'
import { UsuarioCargoEstado } from '../../../application/admin/cargos/constant'
import { TipoDocumento } from '../../../common/constants'
import { SegipService } from '../../external-services/iop/segip/segip.service'
import dayjs from 'dayjs'

@Injectable()
export class UsuarioExtendidoService extends BaseService {
  constructor(
    @Inject(UsuarioRepository)
    private usuarioRepositorio: UsuarioRepository,

    @Inject(PersonaRepository)
    private personaRepositorio: PersonaRepository,

    private ciudadaniaService: CiudadaniaService,

    private readonly segipServices: SegipService,

    @Inject(EntidadInfoRepository)
    private entidadInfoRepositorio: EntidadInfoRepository,

    @Inject(UsuarioExtendidoRepository)
    private usuarioExtendidoRepositorio: UsuarioExtendidoRepository,

    @Inject(VerificaAccesoRepository)
    private verificaAccesoRepositorio: VerificaAccesoRepository,

    @Inject(UsuarioTransferenciaRepository)
    private usuarioTransferenciaRepositorio: UsuarioTransferenciaRepository,

    @Inject(UsuarioCargoRepository)
    private usuarioCargoRepositorio: UsuarioCargoRepository
  ) {
    super()
  }

  async runTransaction<T>(op: (entityManager: EntityManager) => Promise<T>) {
    return await this.usuarioRepositorio.runTransaction<T>(op)
  }

  async obtenerPerfilEntidad(transaction?: EntityManager) {
    return await this.entidadInfoRepositorio.buscarEntidad(transaction)
  }

  async crearUsuario(
    usuarioDto: {
      nombres: string
      primerApellido?: string
      segundoApellido?: string
      nroDocumento: string
      correoElectronico?: string
      fechaNacimiento: string
      genero?: string
      telefono?: string
      tipoDocumento: TipoDocumento
    },
    usuarioAuditoria: string,
    contrastarUsuario = true,
    transaction?: EntityManager
  ) {
    // VERIFICA QUE EL USUARIO NO SE ENCUENTRE REGISTRADO
    const usuario = await this.usuarioRepositorio.buscarUsuarioPorCI(
      usuarioDto.nroDocumento,
      transaction
    )

    if (usuario && usuario.estado !== UsuarioEstado.BAJA) {
      throw new PreconditionFailedException(
        'El usuario ya se encuentra registrado en el sistema'
      )
    }

    // VERIFICA QUE EL CORREO NO SE ENCUENRE REGISTRADO
    if (usuarioDto.correoElectronico) {
      const correo = await this.usuarioRepositorio.buscarUsuarioPorCorreo(
        usuarioDto.correoElectronico,
        transaction
      )

      if (correo) {
        throw new PreconditionFailedException(Messages.EXISTING_EMAIL)
      }
    }

    if (contrastarUsuario) {
      // VERIFICA QUE EL USUARIO ESTE REGISTRADO EN SEGIP
      const datosSegip = await this.segipServices.contrastar({
        nombres: usuarioDto.nombres,
        primerApellido: usuarioDto.primerApellido,
        segundoApellido: usuarioDto.segundoApellido,
        nroDocumento: usuarioDto.nroDocumento,
        fechaNacimiento: dayjs(usuarioDto.fechaNacimiento).toDate(),
        tipoDocumento: usuarioDto.tipoDocumento,
      })

      if (!datosSegip || !datosSegip.finalizado) {
        throw new PreconditionFailedException(
          datosSegip.mensaje || Messages.INVALID_USER_SEGIP
        )
      }

      // VERIFICA QUE EL USUARIO TENGA UNA CUENTA EN CIUDADANIA DIGITAL
      const datosCiudadania = await this.verificarUsuarioCiudadania({
        nroDocumento: usuarioDto.nroDocumento,
        fechaNacimiento: usuarioDto.fechaNacimiento,
        nombres: usuarioDto.nombres,
        primerApellido: usuarioDto.primerApellido,
        segundoApellido: usuarioDto.segundoApellido,
        tipoDocumento: usuarioDto.tipoDocumento,
      })
      if (!datosCiudadania) {
        throw new PreconditionFailedException(Messages.INVALID_USER_CIUDADANIA)
      }
    }

    const personaExistente = await this.personaRepositorio.buscarPersonaPorCI(
      usuarioDto.nroDocumento, // Porque se tiene que guardar el CI + Complemento
      transaction
    )

    const op = async (transaction: EntityManager) => {
      // CREA A LA PERSONA
      let personaId: string | null = null
      if (!personaExistente) {
        const nuevaPersona = await this.personaRepositorio.crear(
          {
            nombres: usuarioDto.nombres,
            primerApellido: usuarioDto.primerApellido,
            segundoApellido: usuarioDto.segundoApellido,
            nroDocumento: usuarioDto.nroDocumento,
            fechaNacimiento: new Date(usuarioDto.fechaNacimiento),
            genero: usuarioDto.genero,
            telefono: usuarioDto.telefono,
            tipoDocumento: usuarioDto.tipoDocumento,
          },
          usuarioAuditoria,
          transaction
        )
        personaId = nuevaPersona.id
      } else {
        personaId = personaExistente.id
        await this.personaRepositorio.actualizar(
          personaExistente.id,
          {
            nombres: usuarioDto.nombres,
            primerApellido: usuarioDto.primerApellido,
            segundoApellido: usuarioDto.segundoApellido,
            nroDocumento: usuarioDto.nroDocumento,
            fechaNacimiento: new Date(usuarioDto.fechaNacimiento),
            genero: usuarioDto.genero,
            telefono: usuarioDto.telefono,
            tipoDocumento: usuarioDto.tipoDocumento,
          },
          usuarioAuditoria,
          transaction
        )
      }

      if (!personaId) {
        throw new PreconditionFailedException('Error al registrar el usuario')
      }

      // CREA AL USUARIO
      if (usuario) {
        await this.usuarioExtendidoRepositorio.activarUsuario(
          usuario.id,
          'Nuevo usuario',
          usuarioAuditoria,
          transaction
        )
        return { id: usuario.id }
      }

      const contrasena = TextService.generateShortRandomText()

      const nuevoUsuario = await this.usuarioRepositorio.crear(
        personaId,
        {
          correoElectronico: usuarioDto.correoElectronico!,
          ciudadaniaDigital: true,
          contrasena: await TextService.encrypt(contrasena),
          usuario: usuarioDto.nroDocumento,
          estado: UsuarioEstado.ACTIVE,
        },
        usuarioAuditoria,
        transaction
      )

      await this.activarUsuarioRol(
        { idRol: IdRolEnum.CIUDADANO, idUsuario: nuevoUsuario.id },
        usuarioAuditoria,
        transaction
      )

      return { id: nuevoUsuario.id }
    }

    return transaction
      ? await op(transaction)
      : await this.usuarioRepositorio.runTransaction(op)
  }

  async activarUsuarioRol(
    datos: { idUsuario: string; idRol: string },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const existeAsignacion =
      await this.usuarioExtendidoRepositorio.buscarAsignacionUsuarioRol(
        datos.idUsuario,
        datos.idRol,
        transaction
      )

    if (existeAsignacion) {
      if (existeAsignacion.estado !== UsuarioRolEstado.ACTIVE) {
        await this.usuarioExtendidoRepositorio.activarAsignacionUsuarioRol(
          existeAsignacion.id,
          usuarioAuditoria,
          transaction
        )
      }
      return { id: existeAsignacion.id }
    }

    return await this.usuarioExtendidoRepositorio.crearUsuarioRol(
      {
        idUsuario: datos.idUsuario,
        idRol: datos.idRol,
      },
      usuarioAuditoria,
      transaction
    )
  }

  async inactivarUsuarioRol(
    datos: { idUsuario: string; idRol: string },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const op = async (transaction: EntityManager) => {
      const existeAsignacion =
        await this.usuarioExtendidoRepositorio.buscarAsignacionUsuarioRol(
          datos.idUsuario,
          datos.idRol,
          transaction
        )

      if (existeAsignacion) {
        if (existeAsignacion.estado !== UsuarioRolEstado.INACTIVE) {
          await this.usuarioExtendidoRepositorio.inactivarAsignacionUsuarioRol(
            existeAsignacion.id,
            usuarioAuditoria,
            transaction
          )
        }
      }

      const userInfo = await this.buscarUsuarioInternoPorId(
        datos.idUsuario,
        transaction
      )
      if (userInfo?.usuarioRol.length === 0) {
        await this.inactivarUsuario(
          {
            idUsuario: datos.idUsuario,
            justificacion:
              'Usuario inactivado automáticamente por no contar con roles activos',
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

  async activarUsuario(
    datos: { idUsuario: string; justificacion: string },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    await this.usuarioExtendidoRepositorio.activarUsuario(
      datos.idUsuario,
      datos.justificacion,
      usuarioAuditoria,
      transaction
    )
  }

  async inactivarUsuario(
    datos: { idUsuario: string; justificacion: string },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    await this.usuarioExtendidoRepositorio.inactivarUsuario(
      datos.idUsuario,
      datos.justificacion,
      usuarioAuditoria,
      transaction
    )
  }

  async darBajaUsuario(
    datos: { idUsuario: string; justificacion: string },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    await this.usuarioExtendidoRepositorio.darBajaUsuario(
      datos.idUsuario,
      datos.justificacion,
      usuarioAuditoria,
      transaction
    )
  }

  async Justificacion(
    datos: { idUsuario: string },
    justifiacion: string,
    usuarioEstado: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    await this.usuarioExtendidoRepositorio.justificacion(
      datos.idUsuario,
      justifiacion,
      usuarioEstado,
      usuarioAuditoria,
      transaction
    )
  }

  async verificarAccesoSistema(
    idUser: string,
    idRol: string // Rol proviene del token
  ): Promise<{ participante: ParticipanteAuditoria | null; ci: string }> {
    const datosUsuario =
      await this.verificaAccesoRepositorio.obtenerInfoEstadoUsuario(
        idUser,
        idRol
      )
    this.logger.debug(
      '/////// VERIFICANDO ACCESO SISTEMA //////////',
      datosUsuario
    )

    if (!datosUsuario) {
      throw new UnauthorizedException()
    }

    if (idRol === IdRolEnum.ADMINISTRADOR_ENTIDAD) {
      return { participante: null, ci: datosUsuario.persona.nroDocumento }
    }

    if (idRol === IdRolEnum.ADMINISTRADOR_CONTACTOS) {
      return { participante: null, ci: datosUsuario.persona.nroDocumento }
    }

    if (idRol === IdRolEnum.CIUDADANO) {
      return {
        participante: {
          tipo: ParamTipoParticipanteHR.USUARIO,
          datosParticipante: [
            {
              tipo: ParamTipoParticipanteHR.USUARIO,
              idTipo: datosUsuario.id,
              nombreTipo: UtilService.armarNombreCompleto(datosUsuario.persona),
            },
          ],
        },
        ci: datosUsuario.persona.nroDocumento,
      }
    }

    if (idRol === IdRolEnum.ENTIDAD_PUBLICA) {
      const idsEntidadPublica = datosUsuario.persona.ciudadanoEntidadList.map(
        (cEntidad) => cEntidad.entidad.id
      )

      if (idsEntidadPublica.length === 0) {
        throw new UnauthorizedException()
      }

      const participanteEntidades =
        datosUsuario.persona.ciudadanoEntidadList.map((cEntidad) => ({
          tipo: ParamTipoParticipanteHR.ENTIDAD,
          idTipo: cEntidad.entidad.id,
          nombreTipo: cEntidad.entidad.nombre,
        }))

      return {
        participante: {
          tipo: ParamTipoParticipanteHR.ENTIDAD,
          datosParticipante: participanteEntidades,
        },
        ci: datosUsuario.persona.nroDocumento,
      }
    }

    if (idRol === IdRolEnum.FUNCIONARIO) {
      const idsCargo = datosUsuario.usuarioCargo.map(
        (uCargo) => uCargo.cargo.id
      )

      if (idsCargo.length === 0) {
        throw new UnauthorizedException()
      }

      const participanteCargos = datosUsuario.usuarioCargo.map((uCargo) => ({
        tipo: ParamTipoParticipanteHR.CARGO,
        idTipo: uCargo.cargo.id,
        nombreTipo: uCargo.cargo.nombre,
        regional: uCargo.cargo.organismo.organismoRegional.regional.id,
        organismo: uCargo.cargo.organismo.id,
        tipoAsignacionCargo: uCargo.tipoAsignacion,
        estadoAsignacionCargo: uCargo.estado as UsuarioCargoEstado,
        esMAE: uCargo.cargo.tipo === ParamTipoCargo.MAE,
        esInterino: uCargo.tipoAsignacion === ParamTipoAsignacionCargo.INTERINO,
      }))

      return {
        participante: {
          tipo: ParamTipoParticipanteHR.CARGO,
          datosParticipante: participanteCargos,
        },
        ci: datosUsuario.persona.nroDocumento,
      }
    }

    if (idRol === IdRolEnum.GESTOR_CORRESPONDENCIA) {
      const idsGestor = datosUsuario.usuarioGestorList.map(
        (uGestor) =>
          uGestor.gestorCorrespondencia.id &&
          !uGestor.gestorCorrespondencia.gestorSalida
      )

      if (idsGestor.length === 0) {
        throw new UnauthorizedException()
      }

      const participanteGestor = datosUsuario.usuarioGestorList.map(
        (uGestor) => ({
          tipo: ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA,
          idTipo: uGestor.gestorCorrespondencia.id,
          nombreTipo: uGestor.gestorCorrespondencia.nombre,
          regional: uGestor.gestorCorrespondencia.regional.id,
        })
      )

      return {
        participante: {
          tipo: ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA,
          datosParticipante: participanteGestor,
        },
        ci: datosUsuario.persona.nroDocumento,
      }
    }

    if (idRol === IdRolEnum.VENTANILLA) {
      const idsVentanilla = datosUsuario.usuarioVentanillaList.map(
        (uVentanilla) => uVentanilla.ventanilla.id
      )

      if (idsVentanilla.length === 0) {
        throw new UnauthorizedException()
      }

      const participanteVentanillas = datosUsuario.usuarioVentanillaList.map(
        (uVentanilla) => ({
          tipo: ParamTipoParticipanteHR.VENTANILLA,
          idTipo: uVentanilla.ventanilla.id,
          nombreTipo: uVentanilla.ventanilla.nombre,
          regional: uVentanilla.ventanilla.regional.id,
          organismo: uVentanilla.ventanilla.organismo.id,
        })
      )

      return {
        participante: {
          tipo: ParamTipoParticipanteHR.VENTANILLA,
          datosParticipante: participanteVentanillas,
        },
        ci: datosUsuario.persona.nroDocumento,
      }
    }

    if (idRol === IdRolEnum.SECRETARIO) {
      return {
        participante: null,
        ci: datosUsuario.persona.nroDocumento,
      }
    }

    if (idRol === IdRolEnum.GESTOR_SALIDA) {
      const idsGestor = datosUsuario.usuarioGestorList.map(
        (uGestor) =>
          uGestor.gestorCorrespondencia.id &&
          uGestor.gestorCorrespondencia.gestorSalida
      )

      if (idsGestor.length === 0) {
        throw new UnauthorizedException()
      }

      const participanteGestor = datosUsuario.usuarioGestorList.map(
        (uGestor) => ({
          tipo: ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA,
          idTipo: uGestor.gestorCorrespondencia.id,
          nombreTipo: uGestor.gestorCorrespondencia.nombre,
          regional: uGestor.gestorCorrespondencia.regional.id,
        })
      )

      return {
        participante: {
          tipo: ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA,
          datosParticipante: participanteGestor,
        },
        ci: datosUsuario.persona.nroDocumento,
      }
    }

    throw new UnauthorizedException()
  }

  async listarUsuariosInternos(paginacionQueryDto: FiltrosUsuarioDto) {
    return await this.usuarioExtendidoRepositorio.listarUsuariosInternos(
      paginacionQueryDto
    )
  }

  async listarUsuariosInternosRegional(paginacionQueryDto: FiltrosUsuarioDto) {
    return await this.usuarioExtendidoRepositorio.listarUsuariosInternosRegional(
      paginacionQueryDto
    )
  }

  async buscarUsuarioInternoPorId(
    idUsuario: string,
    transaction?: EntityManager
  ) {
    return await this.usuarioExtendidoRepositorio.buscarUsuarioInternoPorId(
      idUsuario,
      transaction
    )
  }

  async buscarNombreUsuarioPorId(
    idUsuario: string,
    transaction?: EntityManager
  ) {
    return await this.usuarioExtendidoRepositorio.buscarNombreUsuarioPorId(
      idUsuario,
      transaction
    )
  }

  async obtenerInfoPersona(idUsuario: string, transaction?: EntityManager) {
    return await this.usuarioExtendidoRepositorio.obtenerInfoPersona(
      idUsuario,
      transaction
    )
  }

  async inactivarRolUsuariosLote(
    usuariosId: string[],
    idRol: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const op = async (transaction: EntityManager) => {
      for (const usuarioId of usuariosId) {
        await this.inactivarUsuarioRol(
          { idUsuario: usuarioId, idRol: idRol },
          usuarioAuditoria,
          transaction
        )
      }
    }

    return transaction
      ? await op(transaction)
      : await this.usuarioRepositorio.runTransaction(op)
  }

  async verificarUsuarioCiudadania(usuarioDto: VerificarIdentidadUsuarioDto) {
    const verificar = await this.ciudadaniaService.verificarDatos(usuarioDto)
    if (verificar.codigo !== 2 || !verificar.datos) {
      throw new NotFoundException(Messages.INVALID_USER_CIUDADANIA)
    }
    if (
      verificar.datos[0].numeroDocumento === 0 ||
      verificar.datos[0].tipoDocumento === 0 ||
      verificar.datos[0].complemento === 0 ||
      verificar.datos[0].activo === 0
    ) {
      throw new NotFoundException(Messages.INVALID_USER_CIUDADANIA)
    }

    return {
      mensaje: verificar.mensaje,
    }
  }

  async obtenerParticipantePorRol(
    idRol: FiltroListaDestinatariosDto
  ): Promise<DestinatarioItem[]> {
    // el repository
    const datosUsuario =
      await this.usuarioTransferenciaRepositorio.obtenerInfoUsuariosPorRol(
        idRol
      )
    const usuariosListado: DestinatarioItem[] = []

    datosUsuario.map((usuario) => {
      if (idRol.idRolDestinatario === IdRolEnum.FUNCIONARIO) {
        usuario.usuarioCargo.forEach((usuarioCargo) => {
          usuariosListado.push({
            tipo: ParamTipoParticipanteHR.CARGO,
            idTipo: usuarioCargo.cargo.id,
            nombre: UtilService.armarNombreCompleto(usuario.persona),
            idUsuario: usuario.id,
            titulo: usuarioCargo.cargo.nombre,
            cargoInterino:
              usuarioCargo.tipoAsignacion === ParamTipoAsignacionCargo.INTERINO,
          })
        })
      }
      if (idRol.idRolDestinatario === IdRolEnum.GESTOR_CORRESPONDENCIA) {
        usuario.usuarioGestorList.forEach((usuarioGestor) => {
          usuariosListado.push({
            tipo: ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA,
            idTipo: usuarioGestor.id,
            nombre: UtilService.armarNombreCompleto(usuario.persona),
            idUsuario: usuario.id,
            titulo: usuarioGestor.gestorCorrespondencia.nombre,
            cargoInterino: false,
          })
        })
      }
      if (idRol.idRolDestinatario === IdRolEnum.VENTANILLA) {
        usuario.usuarioVentanillaList.forEach((usuarioVentanilla) => {
          usuariosListado.push({
            tipo: ParamTipoParticipanteHR.VENTANILLA,
            idTipo: usuarioVentanilla.id,
            nombre: UtilService.armarNombreCompleto(usuario.persona),
            idUsuario: usuario.id,
            titulo: usuarioVentanilla.ventanilla.nombre,
            cargoInterino: false,
          })
        })
      }
    })

    return usuariosListado
  }

  async buscarTodosCargosUsuario(
    idUsuario: string,
    transaction?: EntityManager
  ) {
    return await this.usuarioCargoRepositorio.buscarTodasAsignacionesUsuario(
      idUsuario,
      transaction
    )
  }

  async obtenerTotalUsuariosActivos() {
    return await this.usuarioExtendidoRepositorio.obtenerTotalUsuariosActivos()
  }

  async contarUsuariosActivosPorRol(
    idRol: string,
    idUsuarioExcluir: string,
    transaccion?: EntityManager
  ) {
    return await this.usuarioExtendidoRepositorio.contarUsuariosActivosPorRol(
      idRol,
      idUsuarioExcluir,
      transaccion
    )
  }
}
