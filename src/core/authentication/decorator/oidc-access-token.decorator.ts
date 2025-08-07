import {
  createParamDecorator,
  ExecutionContext,
  PreconditionFailedException,
} from '@nestjs/common'
import { TokenSet } from 'openid-client'
import { ClientOidcService } from '../oidc.client'
import { UtilService } from '../../../common/lib/util.service'
import { LoggerService } from '../../logger'

const logger = LoggerService.getInstance()

export const OidcAccessToken = createParamDecorator(
  async (data: unknown, ctx: ExecutionContext) => {
    logger.info('obtener acces_token...')
    const request = ctx.switchToHttp().getRequest()
    if (UtilService.modoPruebaActivado()) {
      return 'DEMO_ACCESS_TOKEN'
    }
    const tokenSet: TokenSet = request.session?.passport?.user?.tokenSet || null
    if (!tokenSet) {
      throw new PreconditionFailedException(
        'El usuario debe estar autenticado con ciudadanía digital'
      )
    }

    const newTokenSet = new TokenSet(tokenSet)
    if (newTokenSet.expired()) {
      logger.info('accessToken expirado!')
      const cliente = await ClientOidcService.getInstance()
      if (!cliente) {
        throw new PreconditionFailedException('Error en datos del cliente')
      }

      const rt = newTokenSet.refresh_token || ''
      const respuesta: TokenSet = await cliente.refresh(rt)

      if (!respuesta || !respuesta.access_token) {
        const errMsg = 'Ocurrió un error al refrescar el token de ciudadanía'
        logger.error(errMsg, { tokenSet })
        throw new PreconditionFailedException(errMsg)
      }

      request.session.passport.user.tokenSet = respuesta

      return respuesta.access_token
    }

    return tokenSet.access_token
  }
)
