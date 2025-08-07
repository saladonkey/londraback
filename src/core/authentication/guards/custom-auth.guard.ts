import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
} from '@nestjs/common'
import { LoggerService } from 'src/core/logger'
import { CustomTokenService } from '../service/customToken.service'

@Injectable()
export class CustomAuthGuard implements CanActivate {
  protected logger = LoggerService.getInstance()
  constructor(
    @Inject(CustomTokenService)
    private customTokenService: CustomTokenService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest()
    let peticionBackend: boolean = false
    const token = request.cookies?.token

    // Verificar si la solicitud proviene del mismo origen (backend)
    if (
      request.headers['x-backendl-key'] ===
        `${process.env.IMAGENES_HTML_KEY}` &&
      !token
    ) {
      this.logger.info(
        'CustomAuthGuard :: Obtener imagen desde el backend con token',
        {
          host: request.headers['host'],
        }
      )
      peticionBackend = true
    }

    const decodedToken = this.customTokenService.decode(token)

    if ((!token || !decodedToken) && !peticionBackend) {
      this.logger.error('Acceso denegado obtener imagen: Token inválido', {
        token,
        decodedToken,
      })
      throw new ForbiddenException('Acceso denegado: Token inválido')
    }

    if (!peticionBackend) {
      const isTokenRevoked = await this.customTokenService.isRevoked(
        decodedToken['jti']
      )
      if (isTokenRevoked) {
        throw new ForbiddenException('Acceso denegado: Token revocado')
      }
    }

    return true
  }
}
