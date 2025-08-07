import { BaseService } from '../../../common/base'
import { Inject, Injectable, UnauthorizedException } from '@nestjs/common'
import { UsuarioService } from '../../usuario/service/usuario.service'
import { JwtService } from '@nestjs/jwt'
import { TextService } from '../../../common/lib/text.service'
import { RefreshTokensService } from './refreshTokens.service'
import {
  JWT_AUDIENCE,
  JWT_ISSUER,
  Status,
  USUARIO_NORMAL,
  USUARIO_SISTEMA,
} from '../../../common/constants'
import { Configurations } from '../../../common/params'
import { Messages } from '../../../common/constants/response-messages'
import dayjs from 'dayjs'
import { MensajeriaService } from '../../external-services/mensajeria/mensajeria.service'
import { PersonaDto } from '../../usuario/dto/persona.dto'
import { ConfigService } from '@nestjs/config'
import { PersonaService } from '../../usuario/service/persona.service'
import { TemplateEmailService } from '../../../common/templates/templates-email.service'
import { Usuario } from '../../usuario/entity/usuario.entity'
import { CambioRolDto } from '../dto/index.dto'
import { UsuarioExtendidoService } from '../../usuario/service/usuarioExtendido.service'
import { IdRolEnum } from '../../authorization/rol.enum'
import { UsuarioRolEstado } from '../../authorization/entity/usuario-rol.entity'
import { EntityManager } from 'typeorm'
import { CiudadanoEntidadService } from '../../../application/admin/ciudadano-entidad/service'

@Injectable()
export class AuthenticationService extends BaseService {
  constructor(
    private readonly personaService: PersonaService,
    private readonly usuarioExtendidoService: UsuarioExtendidoService,
    private readonly usuarioService: UsuarioService,
    private readonly jwtService: JwtService,
    private readonly refreshTokensService: RefreshTokensService,
    private readonly mensajeriaService: MensajeriaService,
    @Inject(ConfigService) private readonly configService: ConfigService,
    private readonly ciudadanoEntidadServicio: CiudadanoEntidadService
  ) {
    super()
  }

  private async verificarBloqueo(usuario: Usuario) {
    if (usuario.intentos < Configurations.WRONG_LOGIN_LIMIT) {
      return false
    }

    if (usuario.fechaBloqueo) {
      return !(usuario.fechaBloqueo && dayjs().isAfter(usuario.fechaBloqueo))
    }

    // generar código y fecha de desbloqueo
    const codigo = TextService.generateUuid()
    const fechaBloqueo = dayjs().add(
      Configurations.MINUTES_LOGIN_LOCK,
      'minute'
    )
    await this.usuarioService.actualizarDatosBloqueo(
      usuario.id,
      codigo,
      fechaBloqueo.toDate()
    )
    // enviar código por email
    const urlDesbloqueo = `${this.configService.get(
      'URL_FRONTEND'
    )}/desbloqueo?q=${codigo}`

    const template =
      TemplateEmailService.armarPlantillaBloqueoCuenta(urlDesbloqueo)

    await this.mensajeriaService.sendEmail(
      usuario.correoElectronico ?? '',
      Messages.SUBJECT_EMAIL_ACCOUNT_LOCKED,
      template,
      `${process.env.MSJ_DE}`
    )
    return true
  }

  async generarIntentoBloqueo(usuario: Usuario) {
    if (dayjs().isAfter(usuario.fechaBloqueo)) {
      // restaurar datos bloqueo
      await this.usuarioService.actualizarDatosBloqueo(usuario.id, null, null)
      await this.usuarioService.actualizarContadorBloqueos(usuario.id, 1)
      return
    }
    const intento = usuario.intentos + 1
    await this.usuarioService.actualizarContadorBloqueos(usuario.id, intento)
  }

  async validarUsuario(usuario: string, contrasena: string) {
    const respuesta = await this.usuarioService.buscarUsuario(usuario)

    if (!respuesta) {
      return null
    }

    if (respuesta?.usuarioRol.length === 0) {
      throw new UnauthorizedException(Messages.NO_PERMISSION_USER)
    }

    if (respuesta?.estado === Status.PENDING) {
      throw new UnauthorizedException(Messages.PENDING_USER)
    }

    if (respuesta?.estado === Status.INACTIVE) {
      throw new UnauthorizedException(Messages.INACTIVE_USER)
    }

    // verificar si la cuenta esta bloqueada
    const verificacionBloqueo = await this.verificarBloqueo(respuesta)

    if (verificacionBloqueo) {
      throw new UnauthorizedException(Messages.USER_BLOCKED)
    }

    const pass = TextService.decodeBase64(contrasena)

    if (!(await TextService.compare(pass, respuesta.contrasena))) {
      await this.generarIntentoBloqueo(respuesta)
      throw new UnauthorizedException(Messages.INVALID_USER_CREDENTIALS)
    }
    // si se logra autenticar con éxito => reiniciar contador de intentos a 0
    if (respuesta.intentos > 0) {
      await this.usuarioService.actualizarContadorBloqueos(respuesta.id, 0)
    }

    return {
      id: respuesta.id,
      roles: respuesta.usuarioRol
        .filter((usuarioRol) => usuarioRol.estado === Status.ACTIVE)
        .map((usuarioRol) => usuarioRol.rol.rol),
      ci: respuesta.persona.nroDocumento,
    }
  }

  async autenticar(user: PassportUser) {
    const usuario = await this.usuarioService.buscarUsuarioId(user.id)

    const rol = this.usuarioService.obtenerRolActual(usuario.roles, user.idRol)

    // crear refresh_token
    const refreshToken = await this.refreshTokensService.create(user.id)

    const payload: PayloadType = {
      id: user.id,
      roles: user.roles,
      idRol: rol.idRol,
      rol: rol.rol,
      jti: refreshToken.id,
    }
    // construir respuesta
    const data = {
      access_token: this.jwtService.sign(payload, {
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
      }),
      access_time: dayjs().valueOf(),
      ...usuario,
      idRol: rol.idRol,
      rol: rol.rol,
    }
    return {
      refresh_token: { id: refreshToken.id },
      data,
    }
  }

  async cambiarRol(user: PassportUser, data: CambioRolDto) {
    const usuarioRol = {
      ...user,
      idRol: data.idRol,
    }

    return await this.autenticar(usuarioRol)
  }

  async validarUsuarioOidc(persona: PersonaDto) {
    const respuesta = await this.usuarioService.buscarUsuarioPorCI(persona)

    if (!respuesta) {
      return null
    }

    if (respuesta?.usuarioRol.length === 0) {
      throw new UnauthorizedException(Messages.NO_PERMISSION_USER)
    }

    const { persona: datosPersona } = respuesta

    if (respuesta.estado === Status.INACTIVE) {
      throw new UnauthorizedException(Messages.INACTIVE_USER)
    }

    // actualizar datos persona
    if (
      datosPersona.nombres !== persona.nombres ||
      datosPersona.primerApellido !== persona.primerApellido ||
      datosPersona.segundoApellido !== persona.segundoApellido ||
      datosPersona.fechaNacimiento !== persona.fechaNacimiento
    ) {
      await this.usuarioService.actualizarDatosPersona(persona)
    }

    return {
      id: respuesta.id,
      roles: respuesta.usuarioRol.map((usuarioRol) => usuarioRol.rol.rol),
    }
  }

  async validarOCrearUsuarioOidc(
    persona: PersonaDto,
    datosUsuario: {
      correoElectronico: string
      nuevoRol: string
    }
  ) {
    const respuesta = await this.usuarioService.buscarUsuarioPorCI(persona)

    if (!respuesta) {
      // No existe persona, o no cuenta con un usuario - registrar

      const respPersona = await this.personaService.buscarPersonaPorCI(persona)

      if (!respPersona) {
        // No existe la persona en base de datos, crear registro completo de persona
        await this.usuarioService.crearConCiudadaniaV2(
          persona,
          datosUsuario,
          USUARIO_NORMAL
        )

        const respuesta = await this.usuarioService.buscarUsuarioPorCI(persona)

        if (!respuesta) {
          return null
        }

        return {
          id: respuesta.id,
          roles: respuesta.usuarioRol.map((usuarioRol) => usuarioRol.rol.rol),
        }
      }

      // Persona existe en base de datos, solo crear usuario
      if (respPersona.estado === Status.INACTIVE) {
        throw new UnauthorizedException(Messages.INACTIVE_PERSON)
      }

      // Actualizar datos persona
      if (
        respPersona.nombres !== persona.nombres ||
        respPersona.primerApellido !== persona.primerApellido ||
        respPersona.segundoApellido !== persona.segundoApellido ||
        respPersona.fechaNacimiento !== persona.fechaNacimiento ||
        respPersona.telefono !== persona.telefono ||
        respPersona.uuidCiudadano !== persona.uuidCiudadano
      ) {
        await this.usuarioService.actualizarDatosPersona(persona)
      }
      // Crear usuario y rol
      await this.usuarioService.crearConPersonaExistente(
        respPersona.id,
        respPersona.nroDocumento,
        datosUsuario,
        USUARIO_NORMAL
      )

      const respuesta = await this.usuarioService.buscarUsuarioPorCI(persona) //??

      if (!respuesta) {
        return null
      }

      return {
        id: respuesta.id,
        roles: respuesta.usuarioRol.map((usuarioRol) => usuarioRol.rol.rol),
      }
    }

    // Persona y usuario existen en BD
    const { estado, persona: datosPersona } = respuesta

    if (estado === Status.INACTIVE) {
      throw new UnauthorizedException(Messages.INACTIVE_USER)
    }

    if (
      datosPersona.nombres !== persona.nombres ||
      datosPersona.primerApellido !== persona.primerApellido ||
      datosPersona.segundoApellido !== persona.segundoApellido ||
      datosPersona.fechaNacimiento !== persona.fechaNacimiento ||
      datosPersona.telefono !== persona.telefono ||
      datosPersona.uuidCiudadano !== persona.uuidCiudadano
    ) {
      // Actualizar datos de persona
      await this.usuarioService.actualizarDatosPersona(persona)
    }

    /// En caso de que el usuario haya sido registrado localmente, pero luego haya iniciado sesión con Ciudadanía
    if (!respuesta.ciudadaniaDigital) {
      await this.usuarioService.actualizarDatos(
        respuesta.id,
        {
          roles: respuesta.usuarioRol.map((value) => value.rol.id),
          ciudadaniaDigital: true,
        },
        USUARIO_SISTEMA
      )
    }

    return {
      id: respuesta.id,
      roles: respuesta.usuarioRol.map((usuarioRol) => usuarioRol.rol.rol),
    }
  }

  async autenticarOidc(user: PassportUser) {
    const usuario = await this.usuarioService.buscarUsuarioId(user.id)

    const rol = this.usuarioService.obtenerRolActual(usuario.roles, user.idRol)

    // crear refresh_token
    const refreshToken = await this.refreshTokensService.create(user.id)

    const payload: PayloadType = {
      id: user.id,
      roles: user.roles,
      idRol: rol.idRol,
      rol: rol.rol,
      jti: refreshToken.id,
    }
    // construir respuesta
    const data = {
      access_token: this.jwtService.sign(payload, {
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
      }),
      access_time: dayjs().valueOf(),
    }
    return {
      refresh_token: { id: refreshToken.id },
      data,
    }
  }

  async verificarAccesoPorLogin(datos: {
    idUsuario?: string
    persona?: PersonaDto
  }) {
    const entidad = await this.usuarioExtendidoService.obtenerPerfilEntidad()

    if (!entidad?.completado) {
      throw new UnauthorizedException('Entidad no configurada')
    }

    const op = async (transaction: EntityManager) => {
      // ACCESO POR CIUDADANÍA
      if (datos.persona) {
        const usuario = await this.usuarioService.buscarUsuarioPorCI(
          { nroDocumento: datos.persona.nroDocumento },
          transaction
        )
        if (!usuario) return

        const usuarioEntidadExiste =
          await this.ciudadanoEntidadServicio.buscarPorNroDocumento(
            datos.persona.nroDocumento,
            transaction
          )

        const uRoles = usuario.usuarioRol
        if (!uRoles.some((uRol) => uRol.estado === UsuarioRolEstado.ACTIVE)) {
          if (usuarioEntidadExiste) {
            await this.usuarioExtendidoService.activarUsuarioRol(
              { idUsuario: usuario.id, idRol: IdRolEnum.ENTIDAD_PUBLICA },
              USUARIO_SISTEMA,
              transaction
            )
          }

          // ACTIVA EL ROL CIUDADANO
          await this.usuarioExtendidoService.activarUsuarioRol(
            { idUsuario: usuario.id, idRol: IdRolEnum.CIUDADANO },
            USUARIO_SISTEMA,
            transaction
          )
          if (usuario.estado === Status.INACTIVE) {
            await this.usuarioExtendidoService.activarUsuario(
              {
                idUsuario: usuario.id,
                justificacion:
                  'Usuario activado automáticamente con el rol CIUDADANO',
              },
              USUARIO_SISTEMA,
              transaction
            )
          }
        }
        return
      }

      // ACCESO CON USUARIO Y CONTRASEÑA
      if (datos.idUsuario) {
        const usuario = await this.usuarioService.buscarUsuarioPorId(
          datos.idUsuario,
          transaction
        )
        if (!usuario) return
        const uRoles = usuario.usuarioRol
        if (!uRoles.some((uRol) => uRol.estado === UsuarioRolEstado.ACTIVE)) {
          // ACTIVA EL ROL CIUDADANO
          await this.usuarioExtendidoService.activarUsuarioRol(
            { idUsuario: usuario.id, idRol: IdRolEnum.CIUDADANO },
            USUARIO_SISTEMA,
            transaction
          )
          await this.usuarioExtendidoService.activarUsuario(
            {
              idUsuario: usuario.id,
              justificacion:
                'Usuario activado automáticamente con el rol CIUDADANO',
            },
            USUARIO_SISTEMA,
            transaction
          )
        }
        return
      }
    }

    return await this.usuarioExtendidoService.runTransaction(op)
  }
}
