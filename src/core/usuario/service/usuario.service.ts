import { BaseService } from '../../../common/base'
import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  PreconditionFailedException,
  Query,
  UnauthorizedException,
} from '@nestjs/common'
import { UsuarioRepository } from '../repository/usuario.repository'
import {
  Status,
  STORAGE_NFS_PATH_FOTO_PERFIL,
  STORAGE_NFS_PATH_TEMPORAL,
  TipoDocumento,
  USUARIO_NORMAL,
} from '../../../common/constants'
import { CrearUsuarioDto } from '../dto/crear-usuario.dto'
import { TextService } from '../../../common/lib/text.service'
import { MensajeriaService } from '../../external-services/mensajeria/mensajeria.service'
import { Messages } from '../../../common/constants/response-messages'
import { AuthorizationService } from '../../authorization/controller/authorization.service'
import { PersonaDto } from '../dto/persona.dto'
import { UsuarioRolRepository } from '../../authorization/repository/usuario-rol.repository'
import { ActualizarUsuarioRolDto } from '../dto/actualizar-usuario-rol.dto'
import { CrearUsuarioCiudadaniaDto } from '../dto/crear-usuario-ciudadania.dto'
import { SegipService } from '../../external-services/iop/segip/segip.service'
import { ConfigService } from '@nestjs/config'
import { TemplateEmailService } from '../../../common/templates/templates-email.service'
import { FiltrosUsuarioDto } from '../dto/filtros-usuario.dto'
import { RolRepository } from '../../authorization/repository/rol.repository'
import { EntityManager } from 'typeorm'
import { CrearUsuarioCuentaDto } from '../dto/crear-usuario-cuenta.dto'
import {
  ActualizarPreferenciaDto,
  archivoImagenDto,
  NuevaContrasenaDto,
  RecuperarCuentaDto,
  ValidarRecuperarCuentaDto,
} from '../dto/recuperar-cuenta.dto'
import { PersonaRepository } from '../repository/persona.repository'
import { UsuarioExtendidoService } from './usuarioExtendido.service'
import { CiudadanoEntidadService } from '../../../application/admin/ciudadano-entidad/service'
import { IdRolEnum } from '../../authorization/rol.enum'
import { RolUsuarioParticipanteDto } from '../dto/rol-usuario-participante'
import { ParamTipoAsignacionCargo } from '../../../common/constants/parametro.enum'
import { UsuarioCargoEstado } from '../../../application/admin/cargos/constant'
import dayjs from 'dayjs'
import { obtenerConfigGlobal } from '../../../common/constants/config-global'
import path from 'path'
import { FileService } from '../../../common/lib/file.service'
import { UtilService } from '../../../common/lib/util.service'
import { PreferenciasDto } from '../dto/actualizar-usuario.dto'

@Injectable()
export class UsuarioService extends BaseService {
  constructor(
    @Inject(UsuarioRepository)
    private usuarioRepositorio: UsuarioRepository,
    @Inject(UsuarioRolRepository)
    private usuarioRolRepositorio: UsuarioRolRepository,
    @Inject(RolRepository)
    private rolRepositorio: RolRepository,
    @Inject(PersonaRepository)
    private personaRepositorio: PersonaRepository,
    private readonly mensajeriaService: MensajeriaService,
    private readonly authorizationService: AuthorizationService,
    private readonly segipServices: SegipService,
    private configService: ConfigService,
    private usuarioExtendidoServicio: UsuarioExtendidoService,
    private ciudadanoEntidadServicio: CiudadanoEntidadService
  ) {
    super()
  }

  async listar(@Query() paginacionQueryDto: FiltrosUsuarioDto) {
    return await this.usuarioRepositorio.listar(paginacionQueryDto)
  }

  async buscarUsuario(usuario: string) {
    return await this.usuarioRepositorio.buscarUsuario(usuario)
  }

  async crear(usuarioDto: CrearUsuarioDto, usuarioAuditoria: string) {
    // verificar si el usuario ya fue registrado
    const usuario = await this.usuarioRepositorio.buscarUsuarioPorCI(
      usuarioDto.persona.nroDocumento
    )

    if (usuario) {
      throw new PreconditionFailedException(Messages.EXISTING_USER)
    }

    // verificar si el correo no esta registrado
    const correo = await this.usuarioRepositorio.buscarUsuarioPorCorreo(
      usuarioDto.correoElectronico
    )

    if (correo) {
      throw new PreconditionFailedException(Messages.EXISTING_EMAIL)
    }

    // Constrastación SEGIP
    const { persona, roles } = usuarioDto
    const contrastaSegip = await this.segipServices.contrastar(persona)

    if (!contrastaSegip?.finalizado) {
      throw new PreconditionFailedException(contrastaSegip?.mensaje)
    }

    const contrasena = TextService.generateShortRandomText()
    const datosCorreo = {
      correo: usuarioDto.correoElectronico,
      asunto: Messages.SUBJECT_EMAIL_ACCOUNT_ACTIVE,
    }

    const op = async (transaction: EntityManager) => {
      usuarioDto.contrasena = await TextService.encrypt(contrasena)
      usuarioDto.estado = Status.ACTIVE

      const persona = await this.personaRepositorio.crear(
        usuarioDto.persona,
        usuarioAuditoria,
        transaction
      )

      const usuario = await this.usuarioRepositorio.crear(
        persona.id,
        {
          ...usuarioDto,
          usuario: usuarioDto.usuario ?? usuarioDto?.persona?.nroDocumento,
        },
        usuarioAuditoria,
        transaction
      )

      await this.usuarioRolRepositorio.crear(
        usuario.id,
        roles,
        usuarioAuditoria,
        transaction
      )

      return usuario
    }

    const crearResult = await this.usuarioRepositorio.runTransaction(op)

    await this.enviarCorreoContrasenia(
      datosCorreo,
      usuarioDto.persona.nroDocumento,
      contrasena
    ).catch((error) => {
      const mensaje = `Falló al enviar la contraseña del usuario por correo electrónico`
      this.logger.error(error, mensaje)
    })

    return crearResult
  }

  async crearCuenta(usuarioDto: CrearUsuarioCuentaDto) {
    // verificar si el usuario ya fue registrado con su correo
    const usuario = await this.usuarioRepositorio.buscarUsuario(
      usuarioDto.correoElectronico
    )

    if (usuario) {
      throw new PreconditionFailedException(Messages.EXISTING_EMAIL)
    }

    // verificar si el correo no esta registrado
    const correo = await this.usuarioRepositorio.buscarUsuarioPorCorreo(
      usuarioDto.correoElectronico
    )

    if (correo) {
      throw new PreconditionFailedException(Messages.EXISTING_EMAIL)
    }

    const rol = await this.rolRepositorio.buscarPorNombreRol('USUARIO')

    if (!rol) {
      throw new PreconditionFailedException(Messages.NO_PERMISSION_FOUND)
    }

    if (!TextService.validateLevelPassword(usuarioDto.contrasenaNueva)) {
      throw new PreconditionFailedException(Messages.INVALID_PASSWORD_SCORE)
    }

    const op = async (transaction: EntityManager) => {
      const personaNueva = await this.personaRepositorio.crear(
        {
          nombres: usuarioDto.nombres,
          primerApellido: '',
          segundoApellido: '',
          nroDocumento: TextService.textToUuid(usuarioDto.correoElectronico),
          fechaNacimiento: new Date(),
          tipoDocumento: TipoDocumento.CI,
        },
        USUARIO_NORMAL,
        transaction
      )

      const usuarioNuevo = await this.usuarioRepositorio.crear(
        personaNueva.id,
        {
          usuario: usuarioDto.correoElectronico,
          correoElectronico: usuarioDto.correoElectronico,
          estado: Status.PENDING,
          contrasena: await TextService.encrypt(usuarioDto.contrasenaNueva),
        },
        USUARIO_NORMAL,
        transaction
      )

      await this.usuarioRolRepositorio.crear(
        usuarioNuevo.id,
        [rol.id],
        USUARIO_NORMAL,
        transaction
      )

      const codigo = TextService.generateUuid()
      const urlActivacion = `${this.configService.get(
        'URL_FRONTEND'
      )}/activacion?q=${codigo}`

      this.logger.info(`📩 urlActivacion: ${urlActivacion}`)

      await this.actualizarDatosActivacion(
        usuarioNuevo.id,
        codigo,
        USUARIO_NORMAL,
        transaction
      )

      const template =
        TemplateEmailService.armarPlantillaActivacionCuentaManual(urlActivacion)

      if (usuarioNuevo.correoElectronico) {
        await this.mensajeriaService
          .sendEmail(
            usuarioNuevo.correoElectronico,
            Messages.NEW_USER_ACCOUNT_VERIFY,
            template,
            `${process.env.MSJ_DE}`
          )
          .catch((err) => {
            const mensaje = `Falló al enviar el correo de activación de cuenta`
            this.logger.error(err, mensaje)
          })
      }
      return usuarioNuevo
    }
    return await this.usuarioRepositorio.runTransaction(op)
  }

  async activarCuenta(codigo: string) {
    const usuario =
      await this.usuarioRepositorio.buscarPorCodigoActivacion(codigo)

    if (!usuario) {
      throw new PreconditionFailedException(Messages.INVALID_USER)
    }

    await this.usuarioRepositorio.actualizar(
      usuario?.id,
      {
        estado: Status.ACTIVE,
        codigoActivacion: null,
      },
      usuario?.id
    )

    const usuarioActualizado = await this.usuarioRepositorio.buscarPorId(
      usuario.id
    )

    if (!usuarioActualizado) {
      throw new PreconditionFailedException(Messages.INVALID_USER)
    }

    return { id: usuarioActualizado.id, estado: usuarioActualizado.estado }
  }

  async recuperarCuenta(recuperarCuentaDto: RecuperarCuentaDto) {
    const usuario = await this.usuarioRepositorio.buscarUsuarioPorCorreo(
      recuperarCuentaDto.correoElectronico
    )

    if (!usuario) {
      this.logger.error('Usuario no encontrado')
      return 'Búsqueda terminada'
    }

    const codigo = TextService.generateUuid()
    const urlRecuperacion = `${this.configService.get(
      'URL_FRONTEND'
    )}/recuperacion?q=${codigo}`

    // this.logger.info(`📩 urlRecuperacion: ${urlRecuperacion}`)

    await this.actualizarDatosRecuperacion(usuario.id, codigo)

    const template =
      TemplateEmailService.armarPlantillaRecuperacionCuenta(urlRecuperacion)

    if (usuario.correoElectronico) {
      await this.mensajeriaService
        .sendEmail(
          usuario.correoElectronico,
          Messages.SUBJECT_EMAIL_ACCOUNT_LOCKED,
          template,
          `${process.env.MSJ_DE}`
        )
        .catch((err) => {
          const mensaje = `Falló al enviar el correo de recuperación de cuenta`
          this.logger.error(err, mensaje)
        })
    }
    return 'Búsqueda terminada'
  }

  async validarRecuperar(validarRecuperarCuentaDto: ValidarRecuperarCuentaDto) {
    const usuario = await this.usuarioRepositorio.buscarPorCodigoRecuperacion(
      validarRecuperarCuentaDto.codigo
    )

    if (!usuario) {
      throw new PreconditionFailedException(Messages.INVALID_USER)
    }

    const codigo = TextService.generateUuid()

    await this.actualizarDatosTransaccionRecuperacion(usuario.id, codigo)

    const usuarioActualizado = await this.usuarioRepositorio.buscarPorId(
      usuario.id
    )

    if (!usuarioActualizado) {
      throw new PreconditionFailedException(Messages.INVALID_USER)
    }

    return { code: usuarioActualizado.codigoTransaccion }
  }

  async nuevaContrasenaTransaccion(nuevaContrasenaDto: NuevaContrasenaDto) {
    const usuario = await this.usuarioRepositorio.buscarPorCodigoTransaccion(
      nuevaContrasenaDto.codigo
    )

    if (!usuario) {
      throw new PreconditionFailedException(Messages.INVALID_USER)
    }

    if (
      !TextService.validateLevelPassword(nuevaContrasenaDto.contrasenaNueva)
    ) {
      throw new PreconditionFailedException(Messages.INVALID_PASSWORD_SCORE)
    }

    await this.usuarioRepositorio.actualizar(
      usuario.id,
      {
        fechaBloqueo: null,
        intentos: 0,
        codigoDesbloqueo: null,
        codigoTransaccion: null,
        codigoRecuperacion: null,
        contrasena: await TextService.encrypt(
          TextService.decodeBase64(nuevaContrasenaDto.contrasenaNueva)
        ),
        estado: Status.ACTIVE,
      },
      usuario.id
    )

    const usuarioActualizado = await this.usuarioRepositorio.buscarPorId(
      usuario.id
    )

    if (!usuarioActualizado) {
      throw new NotFoundException(Messages.INVALID_USER)
    }

    return { id: usuarioActualizado.id }
  }

  async crearConCiudadania(
    usuarioDto: CrearUsuarioCiudadaniaDto,
    usuarioAuditoria: string
  ) {
    const op = async (transaction: EntityManager) => {
      const persona = new PersonaDto()
      persona.nroDocumento = usuarioDto.usuario
      const usuario = await this.usuarioRepositorio.buscarUsuarioPorCI(
        persona.nroDocumento
      )

      if (usuario) {
        throw new PreconditionFailedException(Messages.EXISTING_USER)
      }

      const personaResult = await this.personaRepositorio.crear(
        persona,
        usuarioAuditoria,
        transaction
      )

      usuarioDto.estado = Status.ACTIVE

      const usuarioResult = await this.usuarioRepositorio.crear(
        personaResult.id,
        usuarioDto as CrearUsuarioDto,
        usuarioAuditoria,
        transaction
      )

      const rol = await this.rolRepositorio.buscarPorNombreRol(
        'USUARIO',
        transaction
      )

      if (!rol) {
        throw new NotFoundException(Messages.NO_PERMISSION_FOUND)
      }

      await this.usuarioRolRepositorio.crear(
        usuarioResult.id,
        [rol.id],
        usuarioAuditoria,
        transaction
      )

      return usuarioResult
    }
    return await this.usuarioRepositorio.runTransaction(op)
  }

  private async existeImagen(ruta: string) {
    const existe = await FileService.existFile(ruta)

    if (!existe) {
      throw new NotFoundException(
        `La ruta de la foto actual a actualizar no se encontró.`
      )
    }
  }

  private async existenArchivosImagenes(
    nombreImagenNuevo: string,
    tipoImagen: string,
    nombreImagenActual: string | null
  ) {
    const temp = STORAGE_NFS_PATH_TEMPORAL
    const imgTemporal = path.resolve(temp, tipoImagen, nombreImagenNuevo)
    await this.existeImagen(imgTemporal)
    const ruta = STORAGE_NFS_PATH_FOTO_PERFIL

    const imgNuevo = path.resolve(ruta, nombreImagenNuevo)

    if (nombreImagenActual) {
      const imgActual = path.resolve(ruta, nombreImagenActual)
      return {
        rutaTemporal: imgTemporal,
        rutaNuevo: imgNuevo,
        rutaActual: imgActual,
      }
    }
    return { rutaTemporal: imgTemporal, rutaNuevo: imgNuevo, rutaActual: null }
  }

  private async removerFotoPerfil(imgActual: string) {
    try {
      await FileService.removeFile(imgActual)
    } catch (err) {
      throw new NotFoundException(`No se pudo remover la foto.`)
    }
  }

  private async renombrarFotoPerfil(imgTemporal: string, rutaNuevo: string) {
    try {
      await FileService.rename(imgTemporal, rutaNuevo)
    } catch (err) {
      throw new NotFoundException(
        `La ruta de la foto a actualizar no se encontró.`
      )
    }
  }

  async actualizarFotoPerfil(
    archivo: archivoImagenDto,
    usuarioAuditoria: string,
    nombreImagenActual: string | null,
    transaction?: EntityManager
  ) {
    const { nombreImagenNuevo, tipoImagen, tamanioBytes } = archivo

    if (!(nombreImagenNuevo && tipoImagen && tamanioBytes)) {
      throw new NotFoundException(
        `Faltan datos necesarios para actualizar la foto.`
      )
    }

    const config = obtenerConfigGlobal()
    const max = config.fotoPerfil.tamanioMaximo
    if (Number(tamanioBytes) > max) {
      throw new NotFoundException(
        `La foto es demasiado grande. El tamaño máximo permitido es ${max / (1024 * 1024)} MB.`
      )
    }

    const op = async (transaction: EntityManager) => {
      const { rutaTemporal, rutaNuevo, rutaActual } =
        await this.existenArchivosImagenes(
          nombreImagenNuevo,
          tipoImagen,
          nombreImagenActual
        )

      const usuarioExiste =
        await this.usuarioExtendidoServicio.buscarUsuarioInternoPorId(
          usuarioAuditoria,
          transaction
        )

      if (!usuarioExiste) {
        throw new NotFoundException(Messages.USER_NOT_FOUND)
      }

      if (usuarioExiste.persona.fotoPerfil !== nombreImagenActual) {
        if (!usuarioExiste.persona.fotoPerfil) {
          throw new NotFoundException(
            'La foto de perfil actual no existe o no coincide con la foto esperada.'
          )
        }
      }

      const idPersona = usuarioExiste.persona.id
      const fotoPerfil = nombreImagenNuevo

      await this.usuarioRepositorio.actualizarFotoPerfil(
        fotoPerfil,
        idPersona,
        usuarioAuditoria,
        transaction
      )

      const usuarioActualizado =
        await this.usuarioExtendidoServicio.buscarUsuarioInternoPorId(
          usuarioAuditoria,
          transaction
        )

      if (!usuarioActualizado) {
        throw new NotFoundException(Messages.INVALID_USER)
      }

      if (rutaActual) {
        await this.removerFotoPerfil(rutaActual)
      }

      await this.renombrarFotoPerfil(rutaTemporal, rutaNuevo)

      return 'Foto de perfil Actualizado exitosamente.'
    }
    return transaction
      ? await op(transaction)
      : await this.usuarioRepositorio.runTransaction(op)
  }

  async eliminarFotoPerfilActual(
    nombreImagenActual: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const op = async (transaction: EntityManager) => {
      const ruta = STORAGE_NFS_PATH_FOTO_PERFIL
      const imgActual = path.resolve(ruta, nombreImagenActual)
      //await this.existeImagen(imgActual)  // comentamos validacion de si existe imagen actual

      const usuarioExiste =
        await this.usuarioExtendidoServicio.buscarUsuarioInternoPorId(
          usuarioAuditoria,
          transaction
        )

      if (!usuarioExiste) {
        throw new NotFoundException(Messages.USER_NOT_FOUND)
      }

      if (usuarioExiste.persona.fotoPerfil !== nombreImagenActual) {
        if (!usuarioExiste.persona.fotoPerfil) {
          throw new NotFoundException(
            'La foto de perfil actual no existe o no coincide con la foto esperada.'
          )
        }
      }

      const idPersona = usuarioExiste.persona.id

      await this.usuarioRepositorio.actualizarFotoPerfil(
        null, //eliminamos la foto de perfil actual
        idPersona,
        usuarioAuditoria,
        transaction
      )

      const usuarioActualizado =
        await this.usuarioExtendidoServicio.buscarUsuarioInternoPorId(
          usuarioAuditoria,
          transaction
        )

      if (!usuarioActualizado) {
        throw new NotFoundException(Messages.INVALID_USER)
      }

      await this.removerFotoPerfil(imgActual)

      return 'foto de perfil eliminado exitosamente.'
    }
    return transaction
      ? await op(transaction)
      : await this.usuarioRepositorio.runTransaction(op)
  }

  async actualizarPreferencias(
    data: ActualizarPreferenciaDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const { tipo, valor } = data
    const op = async (transaction: EntityManager) => {
      const usuarioExiste =
        await this.usuarioExtendidoServicio.buscarUsuarioInternoPorId(
          usuarioAuditoria,
          transaction
        )

      if (!usuarioExiste) {
        throw new NotFoundException(Messages.USER_NOT_FOUND)
      }

      const nuevasPreferencias: PreferenciasDto = {
        ...usuarioExiste.preferencias,
      }

      switch (tipo) {
        case 'aspecto':
          nuevasPreferencias.tema = valor as string
          break
        case 'contraste':
          nuevasPreferencias.colorContraste = valor as string
          break
        case 'vistaBandeja':
          nuevasPreferencias.modoVistaTabla = valor as string
          break
        case 'rotacion':
          nuevasPreferencias.rotacionAutomaticaCard = valor as boolean
          break
        default:
          throw new NotFoundException('Tipo de preferencia no válido.')
      }

      await this.usuarioRepositorio.actualizarPreferencia(
        nuevasPreferencias,
        usuarioAuditoria,
        transaction
      )

      return 'Preferencia actualizado exitosamente.'
    }
    return transaction
      ? await op(transaction)
      : await this.usuarioRepositorio.runTransaction(op)
  }

  async crearConPersonaExistente(
    idPersona: string,
    nroDocumento: string,
    otrosDatos: { correoElectronico: string; nuevoRol: string },
    usuarioAuditoria: string
  ) {
    const op = async (transaction: EntityManager) => {
      // verificar si el usuario ya fue registrado
      const usuario = await this.usuarioRepositorio.verificarExisteUsuarioPorCI(
        nroDocumento,
        transaction
      )

      if (usuario) {
        throw new PreconditionFailedException(Messages.EXISTING_USER)
      }

      const usuarioResult = await this.usuarioRepositorio.crear(
        idPersona,
        {
          estado: Status.ACTIVE,
          usuario: nroDocumento,
          correoElectronico: otrosDatos?.correoElectronico,
          ciudadaniaDigital: true,
        },
        usuarioAuditoria,
        transaction
      )

      const nuevosRolesUsuario: string[] = []

      const rol = await this.rolRepositorio.buscarPorNombreRol(
        otrosDatos.nuevoRol,
        transaction
      )

      if (!rol) {
        throw new NotFoundException(Messages.NO_PERMISSION_FOUND)
      }

      nuevosRolesUsuario.push(rol.id)

      const usuarioEntidadExiste =
        await this.ciudadanoEntidadServicio.buscarPorNroDocumento(
          nroDocumento,
          transaction
        )

      if (usuarioEntidadExiste) {
        nuevosRolesUsuario.push(IdRolEnum.ENTIDAD_PUBLICA)
      }

      await this.usuarioRolRepositorio.crear(
        usuarioResult.id,
        nuevosRolesUsuario,
        usuarioAuditoria,
        transaction
      )

      return usuarioResult
    }

    const result = await this.usuarioRepositorio.runTransaction(op)

    return { id: result.id, estado: result.estado }
  }

  async crearConCiudadaniaV2(
    personaCiudadania: PersonaDto,
    otrosDatos: { correoElectronico: string; nuevoRol: string },
    usuarioAuditoria: string
  ) {
    const op = async (transaction: EntityManager) => {
      const persona = new PersonaDto()
      // completar campos de Ciudadanía
      persona.tipoDocumento = personaCiudadania.tipoDocumento
      persona.nroDocumento = personaCiudadania.nroDocumento
      persona.fechaNacimiento = personaCiudadania.fechaNacimiento
      persona.nombres = personaCiudadania.nombres
      persona.primerApellido = personaCiudadania.primerApellido
      persona.segundoApellido = personaCiudadania.segundoApellido
      persona.telefono = personaCiudadania.telefono
      persona.uuidCiudadano = personaCiudadania.uuidCiudadano

      const usuario = await this.usuarioRepositorio.verificarExisteUsuarioPorCI(
        persona.nroDocumento,
        transaction
      )

      if (usuario) throw new PreconditionFailedException(Messages.EXISTING_USER)

      const nuevosRolesUsuario: string[] = []

      const rol = await this.rolRepositorio.buscarPorNombreRol(
        otrosDatos.nuevoRol,
        transaction
      )

      if (!rol) {
        throw new NotFoundException(Messages.NO_PERMISSION_FOUND)
      }

      nuevosRolesUsuario.push(rol.id)

      const usuarioEntidadExiste =
        await this.ciudadanoEntidadServicio.buscarPorNroDocumento(
          persona.nroDocumento,
          transaction
        )

      if (usuarioEntidadExiste) {
        nuevosRolesUsuario.push(IdRolEnum.ENTIDAD_PUBLICA)
      }

      const nuevaPersona = await this.personaRepositorio.crear(
        persona,
        usuarioAuditoria,
        transaction
      )

      const nuevoUsuario = await this.usuarioRepositorio.crear(
        nuevaPersona.id,
        {
          usuario: personaCiudadania.nroDocumento,
          estado: Status.ACTIVE,
          correoElectronico: otrosDatos?.correoElectronico,
          ciudadaniaDigital: true,
        },
        usuarioAuditoria,
        transaction
      )

      await this.usuarioRolRepositorio.crear(
        nuevoUsuario.id,
        nuevosRolesUsuario,
        usuarioAuditoria,
        transaction
      )

      return nuevoUsuario
    }

    const result = await this.usuarioRepositorio.runTransaction(op)

    return { id: result.id, estado: result.estado }
  }

  async activar(idUsuario: string, usuarioAuditoria: string) {
    this.verificarPermisos(idUsuario, usuarioAuditoria)
    const usuario = await this.usuarioRepositorio.buscarPorId(idUsuario)
    const statusValid = [Status.CREATE, Status.INACTIVE, Status.PENDING]

    if (!(usuario && statusValid.includes(usuario.estado as Status))) {
      throw new NotFoundException(Messages.INVALID_USER)
    }

    // cambiar estado al usuario y generar una nueva contrasena
    const contrasena = TextService.generateShortRandomText()

    await this.usuarioRepositorio.actualizar(
      idUsuario,
      {
        contrasena: await TextService.encrypt(contrasena),
        estado: Status.ACTIVE,
      },
      usuarioAuditoria
    )

    const usuarioActualizado = await this.usuarioRepositorio.buscarPorId(
      usuario.id
    )

    if (!usuarioActualizado) {
      throw new PreconditionFailedException(Messages.INVALID_USER)
    }

    if (usuarioActualizado.correoElectronico) {
      // sí está bien ≥ enviar el mail con la contraseña generada
      const datosCorreo = {
        correo: usuarioActualizado.correoElectronico,
        asunto: Messages.SUBJECT_EMAIL_ACCOUNT_ACTIVE,
      }

      await this.enviarCorreoContrasenia(
        datosCorreo,
        usuario.usuario,
        contrasena
      ).catch((err) => {
        const mensaje = `Falló al enviar el correo de activación de cuenta`
        this.logger.error(err, mensaje)
      })
    }

    return { id: usuarioActualizado.id, estado: usuarioActualizado.estado }
  }

  async inactivar(idUsuario: string, usuarioAuditoria: string) {
    this.verificarPermisos(idUsuario, usuarioAuditoria)
    const usuario = await this.usuarioRepositorio.buscarPorId(idUsuario)

    if (!usuario) {
      throw new NotFoundException(Messages.INVALID_USER)
    }

    await this.usuarioRepositorio.actualizar(
      idUsuario,
      {
        estado: Status.INACTIVE,
      },

      usuarioAuditoria
    )

    const usuarioActualizado = await this.usuarioRepositorio.buscarPorId(
      usuario.id
    )

    if (!usuarioActualizado) {
      throw new NotFoundException(Messages.INVALID_USER)
    }

    return {
      id: usuarioActualizado.id,
      estado: usuarioActualizado.estado,
    }
  }

  async enviarCorreoContrasenia(
    datosCorreo: { correo: string; asunto: Messages },
    usuario: string,
    contrasena: string
  ) {
    const url = this.configService.get('URL_FRONTEND')
    const template = TemplateEmailService.armarPlantillaActivacionCuenta(
      url,
      usuario,
      contrasena
    )

    const result = await this.mensajeriaService.sendEmail(
      datosCorreo.correo,
      datosCorreo.asunto,
      template,
      `${process.env.MSJ_DE}`
    )
    return result.finalizado
  }

  verificarPermisos(usuarioAuditoria: string, id: string) {
    if (usuarioAuditoria === id) {
      throw new ForbiddenException(Messages.EXCEPTION_OWN_ACCOUNT_ACTION)
    }
  }

  async actualizarContrasena(
    idUsuario: string,
    contrasenaActual: string,
    contrasenaNueva: string
  ) {
    const hash = TextService.decodeBase64(contrasenaActual)
    const usuario =
      await this.usuarioRepositorio.buscarUsuarioRolPorId(idUsuario)

    if (!(usuario && (await TextService.compare(hash, usuario.contrasena)))) {
      throw new PreconditionFailedException(Messages.INVALID_CREDENTIALS)
    }
    // validar que la contraseña nueva cumpla nivel de seguridad
    const contrasena = TextService.decodeBase64(contrasenaNueva)

    if (!TextService.validateLevelPassword(contrasena)) {
      throw new PreconditionFailedException(Messages.INVALID_PASSWORD_SCORE)
    }

    // guardar en bd
    await this.usuarioRepositorio.actualizar(
      idUsuario,
      {
        contrasena: await TextService.encrypt(contrasena),
        estado: Status.ACTIVE,
      },
      idUsuario
    )

    const usuarioActualizado = await this.usuarioRepositorio.buscarPorId(
      usuario.id
    )

    if (!usuarioActualizado) {
      throw new PreconditionFailedException(Messages.INVALID_USER)
    }

    return {
      id: usuarioActualizado.id,
      estado: usuarioActualizado.estado,
    }
  }

  async restaurarContrasena(idUsuario: string, usuarioAuditoria: string) {
    this.verificarPermisos(idUsuario, usuarioAuditoria)
    const usuario = await this.usuarioRepositorio.buscarPorId(idUsuario)
    const statusValid = [Status.ACTIVE, Status.PENDING]

    if (!(usuario && statusValid.includes(usuario.estado as Status))) {
      throw new NotFoundException(Messages.INVALID_USER)
    }

    const op = async (transaccion: EntityManager) => {
      const contrasena = TextService.generateShortRandomText()
      await this.usuarioRepositorio.actualizar(
        idUsuario,
        {
          contrasena: await TextService.encrypt(contrasena),
        },
        usuarioAuditoria,
        transaccion
      )

      const usuarioActualizado = await this.usuarioRepositorio.buscarPorId(
        idUsuario,
        transaccion
      )

      if (!usuarioActualizado) {
        throw new NotFoundException(Messages.INVALID_USER)
      }

      if (usuarioActualizado.correoElectronico) {
        // sí está bien ≥ enviar el mail con la contraseña generada
        const datosCorreo = {
          correo: usuarioActualizado.correoElectronico,
          asunto: Messages.SUBJECT_EMAIL_ACCOUNT_RESET,
        }

        await this.enviarCorreoContrasenia(
          datosCorreo,
          usuarioActualizado.usuario,
          contrasena
        ).catch((error) => {
          const mensaje = `Ocurrió un error al enviar el correo electrónico para restaurar la contraseña`
          this.logger.error(error, mensaje)
        })
      }

      return usuarioActualizado
    }

    const usuarioResult = await this.usuarioRepositorio.runTransaction(op)

    return { id: usuarioResult.id, estado: usuarioResult.estado }
  }

  async reenviarCorreoActivacion(idUsuario: string, usuarioAuditoria: string) {
    const usuario = await this.usuarioRepositorio.buscarPorId(idUsuario)
    const statusValid = [Status.PENDING]

    if (!(usuario && statusValid.includes(usuario.estado as Status))) {
      throw new NotFoundException(Messages.INVALID_USER)
    }

    const op = async (transaction: EntityManager) => {
      const codigo = TextService.generateUuid()
      const urlActivacion = `${this.configService.get(
        'URL_FRONTEND'
      )}/activacion?q=${codigo}`

      await this.actualizarDatosActivacion(
        usuario.id,
        codigo,
        usuarioAuditoria,
        transaction
      )

      const template =
        TemplateEmailService.armarPlantillaActivacionCuentaManual(urlActivacion)

      if (usuario.correoElectronico) {
        await this.mensajeriaService
          .sendEmail(
            usuario.correoElectronico,
            Messages.NEW_USER_ACCOUNT_VERIFY,
            template,
            `${process.env.MSJ_DE}`
          )
          .catch((error) => {
            const mensaje = `Ocurrió un error al enviar el correo electrónico de activación de cuenta`
            this.logger.error(error, mensaje)
          })
      }

      const usuarioActualizado = await this.usuarioRepositorio.buscarPorId(
        idUsuario,
        transaction
      )

      if (!usuarioActualizado) {
        throw new NotFoundException(Messages.INVALID_USER)
      }

      return usuarioActualizado
    }

    const usuarioResult = await this.usuarioRepositorio.runTransaction(op)

    return { id: idUsuario, estado: usuarioResult.estado }
  }

  async actualizarDatos(
    id: string,
    usuarioDto: ActualizarUsuarioRolDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    this.verificarPermisos(id, usuarioAuditoria)
    // 1. verificar que exista el usuario
    const op = async (transaction: EntityManager) => {
      const usuario = await this.usuarioRepositorio.buscarPorId(id, transaction)

      if (!usuario) {
        throw new NotFoundException(Messages.INVALID_USER)
      }

      const { persona } = usuarioDto

      if (persona) {
        //contrastación SEGIP

        // const contrastaSegip = await this.segipServices.contrastar(persona)
        // if (!contrastaSegip?.finalizado) {
        //   throw new PreconditionFailedException(contrastaSegip?.mensaje)
        // }

        const personaResult = await this.personaRepositorio.buscarPersonaId(
          usuario.idPersona,
          transaction
        )
        if (!personaResult) {
          throw new PreconditionFailedException(Messages.INVALID_USER)
        }

        await this.usuarioRepositorio.ActualizarDatosPersonaId(
          personaResult.id,
          persona,
          transaction
        )
      }

      const { correoElectronico, roles, ciudadaniaDigital } = usuarioDto
      // 2. verificar que el email no este registrado

      if (
        correoElectronico &&
        correoElectronico !== usuario.correoElectronico
      ) {
        const existe = await this.usuarioRepositorio.buscarUsuarioPorCorreo(
          correoElectronico,
          transaction
        )
        if (existe) {
          throw new PreconditionFailedException(Messages.EXISTING_EMAIL)
        }
        await this.usuarioRepositorio.actualizar(
          id,
          {
            correoElectronico: correoElectronico,
          },
          usuarioAuditoria,
          transaction
        )
      }

      if (roles.length > 0) {
        // realizar reglas de roles
        await this.actualizarRoles(id, roles, usuarioAuditoria, transaction)
      }

      if (ciudadaniaDigital) {
        await this.usuarioRepositorio.actualizar(
          id,
          {
            ciudadaniaDigital: ciudadaniaDigital,
          },
          usuarioAuditoria
        )
      }

      return { id: usuario.id }
    }

    if (transaction) {
      const usuarioResult = await op(transaction)
      return { id: usuarioResult.id }
    }

    const usuarioResult = await this.usuarioRepositorio.runTransaction(op)
    return { id: usuarioResult.id }
  }

  async actualizarRoles(
    id: string,
    roles: Array<string>,
    usuarioAuditoria: string,
    transaccion?: EntityManager
  ) {
    const usuarioRoles =
      await this.usuarioRolRepositorio.obtenerRolesPorUsuario(id, transaccion)

    const { inactivos, activos, nuevos } = this.verificarUsuarioRoles(
      usuarioRoles,
      roles
    )

    // ACTIVAR roles inactivos
    if (inactivos.length > 0) {
      await this.usuarioRolRepositorio.activar(
        id,
        inactivos,
        usuarioAuditoria,
        transaccion
      )
    }
    // INACTIVAR roles activos
    if (activos.length > 0) {
      await this.usuarioRolRepositorio.inactivar(
        id,
        activos,
        usuarioAuditoria,
        transaccion
      )
    }
    // CREAR nuevos roles
    if (nuevos.length > 0) {
      await this.usuarioRolRepositorio.crear(
        id,
        nuevos,
        usuarioAuditoria,
        transaccion
      )
    }
  }

  verificarUsuarioRoles(
    usuarioRoles: Array<{
      rol: { id: string }
      estado: string
    }>,
    roles: Array<string>
  ) {
    const inactivos = roles.filter((rol) =>
      usuarioRoles.some(
        (usuarioRol) =>
          usuarioRol.rol.id === rol && usuarioRol.estado === Status.INACTIVE
      )
    )

    const activos = usuarioRoles
      .filter(
        (usuarioRol) =>
          !roles.includes(usuarioRol.rol.id) &&
          usuarioRol.estado === Status.ACTIVE
      )
      .map((usuarioRol) => usuarioRol.rol.id)

    const nuevos = roles.filter((rol) =>
      usuarioRoles.every((usuarioRol) => usuarioRol.rol.id !== rol)
    )

    return {
      activos,
      inactivos,
      nuevos,
    }
  }

  async buscarUsuarioPerfil(id: string, idRol: string) {
    const perfil = await this.buscarUsuarioId(id)
    return {
      ...perfil,
      idRol,
    }
  }

  async buscarUsuarioId(id: string) {
    const usuario = await this.usuarioRepositorio.buscarUsuarioRolPorId(id)

    if (!usuario) {
      throw new NotFoundException(Messages.INVALID_USER)
    }

    const rolesPermitidos: RolUsuarioParticipanteDto[] = []

    let puedeAccederAlSistema = false

    for (const usuarioRol of usuario.usuarioRol) {
      const { id, rol, nombre, bandejaPrincipal } = usuarioRol.rol
      const modulos = await this.authorizationService.obtenerPermisosPorRol(rol)

      try {
        const datosAcceso = usuarioRol.rol.id
          ? await this.usuarioExtendidoServicio.verificarAccesoSistema(
              usuario.id,
              usuarioRol.rol.id
            )
          : null

        if (datosAcceso) {
          rolesPermitidos.push({
            idRol: id,
            rol,
            nombre,
            modulos,
            datosAcceso: datosAcceso,
            bandejaPrincipal,
          })
          puedeAccederAlSistema = true
        }
      } catch (err) {
        // Significa que con este rol no tiene acceso al sistema
        this.logger.error(err)
      }
    }

    if (!puedeAccederAlSistema) {
      throw new UnauthorizedException()
    }

    const entidad = await this.usuarioExtendidoServicio.obtenerPerfilEntidad()
    if (!entidad) throw new NotFoundException(Messages.INVALID_USER)

    const cargosUsuario =
      await this.usuarioExtendidoServicio.buscarTodosCargosUsuario(id)

    const totalCargosTitulares = cargosUsuario?.filter(
      (item) => item.tipoAsignacion === ParamTipoAsignacionCargo.TITULAR
    )

    const totalCargosIntenisos = cargosUsuario?.filter(
      (item) => item.tipoAsignacion === ParamTipoAsignacionCargo.INTERINO
    )

    const cargoTitularActivo = cargosUsuario?.find(
      (item) =>
        (item.estado === UsuarioCargoEstado.ACTIVO ||
          item.estado === UsuarioCargoEstado.AUSENTE) &&
        item.tipoAsignacion === ParamTipoAsignacionCargo.TITULAR
    )

    const cargoInterinoActivo = cargosUsuario?.find(
      (item) =>
        item.estado === UsuarioCargoEstado.ACTIVO &&
        item.tipoAsignacion === ParamTipoAsignacionCargo.INTERINO
    )

    const configGlobal = obtenerConfigGlobal()

    const cargos = {
      totalTitulares: totalCargosTitulares?.length,
      totalInterinos: totalCargosIntenisos?.length,
      titular: cargoTitularActivo?.cargo.id,
      interino: cargoInterinoActivo?.cargo.id,
      estadoAsignacionTitular: cargoTitularActivo?.estado,
      estadoAsignacionInterino: cargoInterinoActivo?.estado,
      fechaFinalizacionInterino: cargoInterinoActivo?.fechaFin
        ? dayjs(cargoInterinoActivo?.fechaFin)
            .locale('es')
            .format('YYYY-MM-DD HH:mm')
        : undefined,
    }

    return {
      id: usuario.id,
      usuario: usuario.usuario,
      urlFotoPerfil: usuario.persona.fotoPerfil
        ? UtilService.armarURLSegura(
            String(process.env.URL_BACKEND),
            `storage/foto-perfil`,
            usuario.persona.fotoPerfil
          )
        : undefined,
      fotoPerfil: usuario.persona.fotoPerfil,
      preferencias: usuario.preferencias,
      correoElectronico: usuario.correoElectronico,
      ciudadania_digital: usuario.ciudadaniaDigital,
      estado: usuario.estado,
      roles: rolesPermitidos.sort((a, b) => a.nombre.localeCompare(b.nombre)),
      persona: usuario.persona,
      tipoEntidad: entidad.tipoInstancia,
      configGlobal: configGlobal,
      entidad: {
        nombre: entidad.nombre,
        sigla: entidad.sigla,
        tipo: entidad.tipoInstancia,
      },
      ...(cargosUsuario ? { cargos } : {}),
    }
  }

  async buscarUsuarioPorId(idUsuario: string, transaction?: EntityManager) {
    return await this.usuarioRepositorio.buscarUsuarioRolPorId(
      idUsuario,
      transaction
    )
  }

  async buscarFotoPerfilUsuarios(
    idUsuarios: string[],
    transaction?: EntityManager
  ) {
    if (idUsuarios.length === 0) return []

    return await this.usuarioRepositorio.buscarFotoPerfilUsuario(
      idUsuarios,
      transaction
    )
  }

  async buscarUsuarioPorCI(
    persona: { nroDocumento: string },
    transaction?: EntityManager
  ) {
    return await this.usuarioRepositorio.buscarUsuarioPorCI(
      persona.nroDocumento,
      transaction
    )
  }

  async actualizarContadorBloqueos(idUsuario: string, intento: number) {
    return await this.usuarioRepositorio.actualizarContadorBloqueos(
      idUsuario,
      intento
    )
  }

  async actualizarDatosBloqueo(
    idUsuario: string,
    codigo: string | null,
    fechaBloqueo: Date | null
  ) {
    return await this.usuarioRepositorio.actualizarDatosBloqueo(
      idUsuario,
      codigo,
      fechaBloqueo
    )
  }

  async actualizarDatosRecuperacion(idUsuario: string, codigo: string) {
    return await this.usuarioRepositorio.actualizarDatosRecuperacion(
      idUsuario,
      codigo
    )
  }

  async actualizarDatosActivacion(
    idUsuario: string,
    codigo: string,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    return await this.usuarioRepositorio.actualizarDatosActivacion(
      idUsuario,
      codigo,
      usuarioAuditoria,
      transaction
    )
  }

  async actualizarDatosTransaccionRecuperacion(
    idUsuario: string,
    codigo: string
  ) {
    return await this.usuarioRepositorio.actualizarDatosTransaccion(
      idUsuario,
      codigo
    )
  }

  async desbloquearCuenta(codigo: string) {
    const usuario =
      await this.usuarioRepositorio.buscarPorCodigoDesbloqueo(codigo)
    if (usuario?.fechaBloqueo) {
      await this.usuarioRepositorio.actualizar(
        usuario.id,
        {
          fechaBloqueo: null,
          intentos: 0,
          codigoDesbloqueo: null,
        },
        USUARIO_NORMAL
      )
    }
    return { codigo }
  }

  async actualizarDatosPersona(datosPersona: PersonaDto) {
    return await this.usuarioRepositorio.actualizarDatosPersona(datosPersona)
  }

  obtenerRolActual(
    roles: Array<{ idRol: string; rol: string }>,
    idRol: string | null | undefined
  ) {
    if (roles.length < 1) {
      throw new UnauthorizedException(`El usuario no cuenta con roles.`)
    }

    // buscar el primer rol, dando ciertas prioridades
    if (!idRol) {
      const rolAdmin = roles.find(
        (rol) => rol.idRol === IdRolEnum.ADMINISTRADOR_ENTIDAD
      )
      if (rolAdmin) {
        return rolAdmin
      }

      const rolVentanilla = roles.find(
        (rol) => rol.idRol === IdRolEnum.VENTANILLA
      )
      if (rolVentanilla) {
        return rolVentanilla
      }

      const rolGestor = roles.find(
        (rol) => rol.idRol === IdRolEnum.GESTOR_CORRESPONDENCIA
      )
      if (rolGestor) {
        return rolGestor
      }

      const rolSecretario = roles.find(
        (rol) => rol.idRol === IdRolEnum.SECRETARIO
      )
      if (rolSecretario) {
        return rolSecretario
      }

      const rolFuncionario = roles.find(
        (rol) => rol.idRol === IdRolEnum.FUNCIONARIO
      )
      if (rolFuncionario) {
        return rolFuncionario
      }

      return roles[0]
    }

    // buscar el rol activo
    const rol = roles.find((item) => item.idRol === idRol)
    if (!rol) {
      throw new UnauthorizedException(`Rol no permitido.`)
    }
    return rol
  }

  async obtenerCodigoTest(idUser: string) {
    return await this.usuarioRepositorio.obtenerCodigoTest(idUser)
  }
}
