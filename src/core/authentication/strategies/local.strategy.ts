import { BaseException, LoggerService } from '../../logger'
import { Injectable, UnauthorizedException } from '@nestjs/common'
import { PassportStrategy } from '@nestjs/passport'
import { Strategy } from 'passport-local'
import { AuthenticationService } from '../service/authentication.service'

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  protected logger = LoggerService.getInstance()

  constructor(private readonly autenticacionService: AuthenticationService) {
    super({
      usernameField: 'usuario',
      passwordField: 'contrasena',
    })
  }

  async validate(username: string, password: string): Promise<PassportUser> {
    try {
      const usuario = await this.autenticacionService.validarUsuario(
        username,
        password
      )
      if (!usuario) {
        throw new UnauthorizedException()
      }

      await this.verificaAcceso(usuario.id)

      return { id: usuario.id, roles: usuario.roles, ci: usuario.ci }
    } catch (err) {
      const errorInfo = new BaseException(err)
      this.logger.error(errorInfo, username)
      return {
        error: errorInfo.obtenerMensajeCliente(),
        id: String(username),
        roles: [],
        ci: '',
      }
    }
  }

  async verificaAcceso(idUsuario: string) {
    await this.autenticacionService.verificarAccesoPorLogin({
      idUsuario,
    })
  }
}
