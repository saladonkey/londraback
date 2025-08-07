import { ValidationPipe, ValidationError, HttpStatus } from '@nestjs/common'
import { Injectable } from '@nestjs/common'
import { BaseException, ERROR_CODE } from '../../core/logger'
import { HttpMessages } from '../../core/logger/messages'

@Injectable()
export class CustomValidationPipe extends ValidationPipe {
  constructor() {
    super({
      transform: true,
      exceptionFactory: (validationErrors: ValidationError[] = []) => {
        const { erroresValidacion, erroresTextoPlano } =
          armarErroresValidacion(validationErrors)
        return new BaseException(undefined, {
          codigo: ERROR_CODE.DTO_VALIDATION_ERROR,
          httpStatus: HttpStatus.BAD_REQUEST,
          causa: erroresTextoPlano,
          mensaje: HttpMessages.EXCEPTION_BAD_REQUEST,
          accion: 'Verificar las propiedades definidas en el DTO',
          clientInfo: { erroresValidacion },
        })
      },
    })
  }
}

export function armarErroresValidacion(
  validationErrors: ValidationError[] = []
) {
  const erroresTextoPlano: string[] = []

  const parseErrors = (errors: ValidationError[], parentPath = '') => {
    return errors.reduce((acc, err) => {
      const propertyPath = parentPath
        ? `${parentPath}.${err.property}`
        : err.property

      if (err.constraints) {
        const mensajes = Object.values(err.constraints)
        erroresTextoPlano.push(
          ...mensajes.map((msg) => `${propertyPath} ${msg}`)
        )
        acc[propertyPath] = mensajes
      }

      if (err.children && err.children.length > 0) {
        Object.assign(acc, parseErrors(err.children, propertyPath))
      }

      return acc
    }, {})
  }

  const erroresValidacion = parseErrors(validationErrors)
  return { erroresValidacion, erroresTextoPlano: erroresTextoPlano.join(' | ') }
}
