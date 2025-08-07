import { LoggerService } from '../../logger'
import {
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import { AuthGuard } from '@nestjs/passport'
import { Request } from 'express'
import { CustomTokenService } from '../service/customToken.service'
import { Reflector } from '@nestjs/core'
import { NidoLondrasException } from '../../../common/exceptions'
import {
  CodigosRespuestaLondraEnum,
  JWT_AUDIENCE_SISTEMAS_EXTERNOS,
  JWT_ISSUER,
  SistemasExternosEnum,
} from '../../../common/constants'

@Injectable()
export class JwtNidoLondrasAuthGuard extends AuthGuard('jwt-nido-londras') {
  protected logger = LoggerService.getInstance()
  constructor(
    @Inject(CustomTokenService)
    private customTokenService: CustomTokenService,
    private reflector: Reflector
  ) {
    super()
  }
  async canActivate(context: ExecutionContext) {
    const {
      originalUrl,
      query,
      route,
      headers,
      method: action,
    } = context.switchToHttp().getRequest() as Request
    const resource = Object.keys(query).length ? route.path : originalUrl

    try {
      if (!headers.authorization) {
        throw new ForbiddenException()
      }
      const token: string = headers?.authorization?.replace('Bearer ', '')
      const decode = this.customTokenService.decode(token)

      if (token && decode) {
        const revokeToken = await this.customTokenService.isRevoked(
          decode['jti']
        )
        if (revokeToken) throw new ForbiddenException()

        if (!decode['iss'] || decode['iss'] !== JWT_ISSUER) {
          throw new UnauthorizedException('Token inválido', {
            cause: `El token no ha sido generado por el sistema. token=...${token.substring(token.length - 20)} decode=${JSON.stringify(decode)}`,
          })
        }

        const jwtAudienceNido =
          JWT_AUDIENCE_SISTEMAS_EXTERNOS[SistemasExternosEnum.NIDO_LONDRAS]

        if (!decode['aud'] || decode['aud'] !== jwtAudienceNido) {
          throw new UnauthorizedException('Token inválido', {
            cause: `El token no ha sido generado para consumir este recurso. token=...${token.substring(token.length - 20)} decode=${JSON.stringify(decode)}`,
          })
        }
      } else throw new ForbiddenException()
      const isPermitted = (await super.canActivate(context)) as boolean
      if (!isPermitted) throw new ForbiddenException()
    } catch (err) {
      const token = headers.authorization
        ? `...${headers.authorization.substring(headers.authorization.length - 20)}`
        : String(headers.authorization)

      throw new NidoLondrasException({
        error: err,
        codigo: CodigosRespuestaLondraEnum.ERROR_TOKEN_INVALIDO,
        metadata: {
          msg: `JWT ${action} ${resource} -> false - Token inválido (${token})`,
        },
      })
    }

    return true
  }
}
