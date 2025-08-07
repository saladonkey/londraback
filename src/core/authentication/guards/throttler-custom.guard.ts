import {
  ThrottlerGuard,
  ThrottlerException,
  ThrottlerModuleOptions,
  ThrottlerStorageService,
  getStorageToken,
} from '@nestjs/throttler'
import { THROTTLER_OPTIONS } from '@nestjs/throttler/dist/throttler.constants'
import { ExecutionContext, Inject, Injectable } from '@nestjs/common'
import { LoggerService } from '../../logger'
import { Reflector } from '@nestjs/core'
import { Request } from 'express'
import { createHash } from 'crypto'

@Injectable()
export class CustomThrottlerGuard extends ThrottlerGuard {
  protected logger = LoggerService.getInstance()

  constructor(
    @Inject(THROTTLER_OPTIONS)
    protected readonly options: ThrottlerModuleOptions,
    @Inject(getStorageToken())
    protected readonly storageService: ThrottlerStorageService,
    protected readonly reflector: Reflector
  ) {
    super(options, storageService, reflector)
  }

  /**
   * Reducir la longitud del token a un hash SHA256.
   * @param token - El token a verificar.
   * @returns El hash SHA256 del token.
   */
  private hashToken(token: string) {
    return createHash('sha256').update(token).digest('hex')
  }

  /**
   * Método para obtener el tracker (IP o token) de la solicitud.
   * @param req - La solicitud HTTP.
   * @returns El tracker (IP o token) de la solicitud.
   */
  protected async getTracker(req: Request): Promise<string> {
    const token = this.extractTokenFromRequest(req)

    if (!token) {
      // Si no hay token, usamos IP como fallback
      return req.ip || 'anonymous'
    }

    return await this.hashToken(token)
  }

  private extractTokenFromRequest(req: Request): string | null {
    const authHeader = req.headers['authorization'] as string | undefined

    if (authHeader && authHeader.startsWith('Bearer ')) {
      // OMITIR 'Bearer ' del token
      return authHeader.substring(7)
    }

    return null
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const { req } = this.getRequestResponse(context)

    const handler = context.getHandler()
    const controllerClass = context.getClass()

    this.logger.debug('[THROTTLER]:::', {
      route: req.route?.path || req.path,
      originalUrl: req.originalUrl,
      method: req.method,
      handlerName: handler.name,
      controllerName: controllerClass.name,
      tracker: await this.getTracker(req as Request),
      throttlerOptions: this.reflector.get(
        'throttlerOptions',
        context.getClass()
      ),
    })

    try {
      this.logger.info('[THROTTLER origen solicitud]:::', {
        ip: req.ip,
        path: req.path,
        method: req.method,
      })
      const result = await super.canActivate(context)
      this.logger.debug('[THROTTLER result]:::', result)
      return result
    } catch (error) {
      this.logger.error('[THROTTLER error]::', error)
      if (error instanceof ThrottlerException) {
        throw new ThrottlerException(
          'Demasiadas solicitudes. Por favor, espera un momento antes de intentar nuevamente.'
        )
      }

      throw new ThrottlerException(
        'Servicio temporalmente no disponible. Por favor, intenta nuevamente en unos momentos.'
      )
    }
  }
}
