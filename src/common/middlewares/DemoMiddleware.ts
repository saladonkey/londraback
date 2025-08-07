import {
  Injectable,
  NestMiddleware,
  PreconditionFailedException,
} from '@nestjs/common'
import { Request, Response, NextFunction } from 'express'
import { UtilService } from '../lib/util.service'
import { LoggerService } from '../../core/logger'

@Injectable()
export class DemoMiddleware implements NestMiddleware {
  private logger = LoggerService.getInstance()

  use(req: Request, res: Response, next: NextFunction) {
    if (
      UtilService.modoPruebaActivado() &&
      !(
        req.headers &&
        req.headers['test-mode'] &&
        req.headers['test-mode'] === '1'
      )
    ) {
      this.logger.warn(
        'El servicio se encuentra desplegado en modo de prueba (DEMO habilitado) por lo que solo se aceptan peticiones de prueba.'
      )
      throw new PreconditionFailedException('Servicio en mantenimiento (demo)')
    }
    next()
  }
}
