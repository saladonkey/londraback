import { BadRequestException, Injectable, NestMiddleware } from '@nestjs/common'
import { NextFunction, Request, Response } from 'express'
import { AuthZManagementService } from 'nest-authz'

@Injectable()
export class ContentTypeMiddleware implements NestMiddleware {
  constructor(private readonly rbacSrv: AuthZManagementService) {}

  // eslint-disable-next-line require-await
  async use(req: Request, res: Response, next: NextFunction) {
    const contentType = req.headers['content-type']
    if (contentType) {
      const contentTypeArray = contentType?.split(';')
      if (contentTypeArray.length === 2) {
        if (
          !(
            contentTypeArray[0] === 'multipart/form-data' &&
            contentTypeArray[1].includes('boundary=')
          )
        )
          throw new BadRequestException()
      } else {
        if (contentType !== 'application/json') {
          throw new BadRequestException()
        }
      }
    }
    next()
  }
}
