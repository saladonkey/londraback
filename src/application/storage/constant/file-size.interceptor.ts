import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  PreconditionFailedException,
} from '@nestjs/common'
import { Observable, throwError } from 'rxjs'
import { catchError } from 'rxjs/operators'

@Injectable()
export class FileSizeInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(
      catchError((error) => {
        if (error.message === 'File too large') {
          const maxFileSizeMB = Number(process.env.LIMIT_FILE_SIZE_MB) || 10
          const errorMessage = `El archivo supera el tamaño máximo permitido de ${maxFileSizeMB} MB.`
          return throwError(() => new PreconditionFailedException(errorMessage))
        }
        return throwError(() => error)
      })
    )
  }
}
