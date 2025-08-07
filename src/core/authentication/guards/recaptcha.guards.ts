import { HttpService } from '@nestjs/axios'
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  PreconditionFailedException,
} from '@nestjs/common'
import { LoggerService } from '../../logger'
import dotenv from 'dotenv'
import { Client } from '@mosparo/api-client'

dotenv.config()

@Injectable()
export class RecaptchaGuard implements CanActivate {
  protected logger = LoggerService.getInstance()
  constructor(private httpService: HttpService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest()
    const { headers } = request
    const HEADER = 'authorization'

    if (!headers || !headers[HEADER]) return false
    const token = JSON.parse(headers[HEADER])
    try {
      const client = new Client(
        `${process.env.MOSPARO_HOST}`,
        `${process.env.MOSPARO_PUBLICKEY}`,
        `${process.env.MOSPARO_PRIVATEKEY}`,
        {}
      )
      const mosparoSubmitToken = token._mosparo_submitToken
      const mosparoValidationToken = token._mosparo_validationToken

      const verificationResult = await client.verifySubmission(
        token,
        mosparoSubmitToken,
        mosparoValidationToken
      )
      this.logger.info(
        `[Respuesta Mosparo]: ${JSON.stringify(verificationResult)}`
      )
      if (verificationResult.submittable && verificationResult.valid) {
        return true
      }
      throw new PreconditionFailedException(`Existió problemas al verificar`)
    } catch (error) {
      throw new PreconditionFailedException(`Ocurrió un problema al verificar`)
    }
  }
}
