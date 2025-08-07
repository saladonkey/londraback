import 'express-session'
import { ParticipanteAuditoria } from '../common/dto/abstract-controller.dto'
import { TokenSet } from 'openid-client'
import { SistemasExternosEnum } from '../common/constants'

declare global {
  type PassportUser = {
    id: string // colocar el tipo según el modelo usuario.entity
    ci: string
    roles: Array<string>
    idRol?: string // rol principal
    rol?: string // rol principal
    idToken?: string
    accessToken?: string
    refreshToken?: string
    exp?: number
    iat?: number
    tokenSet?: TokenSet
    error?: string
    endSessionURL?: string
    jti?: string
    participante?: ParticipanteAuditoria | null
    scope?: SistemasExternosEnum
  }

  type PayloadType = {
    id: string
    roles: Array<string>
    idRol?: string // rol principal
    rol?: string // rol principal
    exp?: number
    iat?: number
    jti?: string
    scope?: SistemasExternosEnum
  }
}

declare module 'express-serve-static-core' {
  interface Request {
    startTime?: number
    user?: PassportUser
  }
}

declare module 'express-session' {
  interface SessionData {
    origen: string
    passport: {
      user: PassportUser
    }
  }
}
