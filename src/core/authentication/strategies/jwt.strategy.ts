import { LoggerService } from '../../logger'
import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PassportStrategy } from '@nestjs/passport'
import { ExtractJwt, Strategy } from 'passport-jwt'
import { UsuarioExtendidoService } from '../../usuario/service/usuarioExtendido.service'

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  protected logger = LoggerService.getInstance()

  constructor(
    private configService: ConfigService,
    private usuarioExtendidoService: UsuarioExtendidoService
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get('JWT_SECRET'),
    })
  }

  async validate(payload: PayloadType): Promise<PassportUser> {
    const datosAcceso = payload.idRol
      ? await this.usuarioExtendidoService.verificarAccesoSistema(
          payload.id,
          payload.idRol
        )
      : null
    return {
      id: payload.id,
      ci: datosAcceso?.ci || '',
      roles: payload.roles,
      idRol: payload.idRol,
      rol: payload.rol,
      exp: payload.exp,
      iat: payload.iat,
      jti: payload.jti,
      participante: datosAcceso?.participante,
    }
  }
}
