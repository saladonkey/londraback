import { LoggerService } from '../../logger'
import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PassportStrategy } from '@nestjs/passport'
import { ExtractJwt, Strategy } from 'passport-jwt'

@Injectable()
export class JwtServicioExternoStrategy extends PassportStrategy(
  Strategy,
  'jwt-serv-externo'
) {
  protected logger = LoggerService.getInstance()

  constructor(private configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get('JWT_SECRET'),
    })
  }

  async validate(payload: PayloadType): Promise<PassportUser> {
    return await Promise.resolve({
      id: '0',
      ci: '',
      roles: [],
      scope: payload.scope,
      exp: payload.exp,
      iat: payload.iat,
      jti: payload.jti,
    })
  }
}
