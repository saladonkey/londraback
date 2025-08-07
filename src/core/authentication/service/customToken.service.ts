import { Inject, Injectable } from '@nestjs/common'

import dotenv from 'dotenv'
import { CACHE_MANAGER } from '@nestjs/cache-manager'
import { Cache } from 'cache-manager'
import { JwtService, JwtSignOptions, JwtVerifyOptions } from '@nestjs/jwt'
import * as jwt from 'jsonwebtoken'
import { BaseService } from '../../../common/base'

dotenv.config()

@Injectable()
export class CustomTokenService extends BaseService {
  constructor(
    @Inject(CACHE_MANAGER)
    private invalidTokensCache: Cache,
    private jwtService: JwtService
  ) {
    super()
  }

  async revokeToken(jti: string, grantId: string, expiresAt: Date) {
    const now = new Date()

    const milisegundosRestantes = expiresAt.getTime() - now.getTime()

    const invalidToken = {
      jti: jti,
      grantId: grantId,
      expiresAt: milisegundosRestantes + 1000,
    }
    if (invalidToken.expiresAt <= 0) {
      invalidToken.expiresAt = 0
    }
    // this.logger.warn('Se invalidara el token: ', invalidToken)
    await this.invalidTokensCache.set(jti, invalidToken, invalidToken.expiresAt)
  }

  async isRevoked(jti: string) {
    const invalidToken = await this.invalidTokensCache.get(jti)
    return !!invalidToken
  }

  async removeByJti(jti: string) {
    return await this.invalidTokensCache.del(jti)
  }

  async signAsync(payload: object, options?: JwtSignOptions): Promise<string> {
    return await this.jwtService.signAsync(payload, options)
  }

  sign(payload: object, options?: JwtSignOptions): string {
    return this.jwtService.sign(payload, options)
  }

  async verifyAsync<T extends object = any>(
    token: string,
    options?: JwtVerifyOptions
  ): Promise<T> {
    return await this.jwtService.verifyAsync<T>(token, options)
  }

  verify<T extends object = any>(token: string, options?: JwtVerifyOptions): T {
    return this.jwtService.verify<T>(token, options)
  }

  decode<T = any>(token: string, options?: jwt.DecodeOptions): T {
    return this.jwtService.decode<T>(token, options)
  }
}
