import { BaseException, LoggerService } from '../../../core/logger'
import {
  CanActivate,
  ExecutionContext,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { Request } from 'express'
import { ConfigService } from '@nestjs/config'

@Injectable()
export class JwtClientGuard implements CanActivate {
  protected logger = LoggerService.getInstance()

  constructor(
    private configService: ConfigService,
    private jwtService: JwtService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const {
      originalUrl,
      query,
      route,
      method: action,
    } = context.switchToHttp().getRequest() as Request

    const resource = Object.keys(query).length ? route.path : originalUrl
    try {
      const request = context.switchToHttp().getRequest()

      const token = this.extractTokenFromHeader(request)
      if (!token) {
        throw new UnauthorizedException()
      }

      await this.jwtService.verifyAsync(token, {
        secret: this.configService.get('JWT_SECRET'),
      })
    } catch (error) {
      throw new BaseException(error, {
        accion: 'Verificar que el token sea el correcto',
        mensaje: 'Acceso no autorizado',
        causa: 'El token del cliente (servicio externo) no pudo ser verificado',
        metadata: {
          msg: `JWT - ${action} ${resource} :: No autorizado para el servicio externo`,
        },
        httpStatus: HttpStatus.UNAUTHORIZED,
      })
    }

    return true
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? []
    return type === 'Bearer' ? token : type
  }
}
