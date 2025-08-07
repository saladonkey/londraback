import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  PreconditionFailedException,
} from '@nestjs/common'
import { Observable } from 'rxjs'
import { Client } from '@mosparo/api-client'
import { LoggerService } from '../../../core/logger'
import { UtilService } from '../../../common/lib/util.service'

@Injectable()
export class FileMosparoInterceptor implements NestInterceptor {
  protected logger = LoggerService.getInstance()

  async intercept(
    context: ExecutionContext,
    next: CallHandler
  ): Promise<Observable<any>> {
    const request = context.switchToHttp().getRequest()
    const { headers, body } = request

    if (UtilService.modoPruebaActivado()) {
      this.logger.info(
        'Modo prueba activado, omitiendo verificación de captcha con Mosparo'
      )
      return next.handle()
    }

    const origen = body?.origen || headers['file-origin']

    if (!origen) {
      this.logger.error('[MOSPARO]:: Origen no encontrado en los headers')
      throw new PreconditionFailedException(
        'Existió un problema al verificar el origen de la solicitud por favor vuelva a intentarlo'
      )
    }

    const submitToken = headers['x-mosparo-submit-token']
    const validationToken = headers['x-mosparo-validation-token']

    if (origen === 'editor') {
      this.logger.info('Origen: editor')
      return next.handle()
    }

    if (!submitToken || !validationToken) {
      this.logger.error('[MOSPARO]:: Tokens no encontrados en los headers')
      throw new PreconditionFailedException(
        'Existió un problema al verificar el origen de la solicitud por favor vuelva a intentarlo'
      )
    }

    try {
      const client = new Client(
        `${process.env.MOSPARO_HOST}`,
        `${process.env.MOSPARO_PUBLICKEY}`,
        `${process.env.MOSPARO_PRIVATEKEY}`,
        {
          allowHttps: true,
        }
      )

      const formData = {
        origen: origen || '',
      }
      const verificationResult = await client.verifySubmission(
        formData,
        submitToken,
        validationToken
      )

      this.logger.info(
        '[MOSPARO]:: Verificación de origen:',
        JSON.stringify(verificationResult)
      )

      if (
        !verificationResult.isValid() ||
        !verificationResult.isSubmittable()
      ) {
        const issues = verificationResult.getIssues()
        if (issues && issues.length > 0) {
          issues.forEach((issue, index) => {
            this.logger.error(`Issue ${index + 1}: ${issue.message}`)
          })
        }
        throw new PreconditionFailedException(
          'Verificación de origen fallo, por favor vuelva a intentarlo'
        )
      }

      return next.handle()
    } catch (error) {
      this.logger.error('[MOSPARO ERROR VERIFICACIÓN]:::', error)
      throw new PreconditionFailedException(
        'Ocurrió un problema al verificar el origen de la solicitud por favor vuelva a intentarlo'
      )
    }
  }
}
