import {
  BaseException,
  BaseExceptionOptions,
  Metadata,
} from '../../core/logger'

export class ExternalServiceException extends BaseException {
  constructor(servicio: string, error: unknown)
  constructor(servicio: string, error: unknown, mensaje: string)
  constructor(servicio: string, error: unknown, opt: BaseExceptionOptions)
  constructor(
    servicio: string,
    error: unknown,
    mensaje: string,
    metadata: Metadata
  )
  constructor(servicio: string, error: unknown, ...args: unknown[]) {
    // Caso 1:
    // (servicio: string, error: unknown= => void
    if (args.length === 0) {
      super(error, {
        modulo: servicio,
      })
    }

    // Caso 2:
    // (servicio: string, error: unknown, mensaje: string= => void
    else if (args.length === 1 && typeof args[0] === 'string') {
      super(error, {
        modulo: servicio,
        mensaje: args[0],
      })
    }

    // Caso 3:
    // (servicio: string, error: unknown, opt: BaseExceptionOptions= => void
    else if (args.length === 1 && typeof args[0] !== 'string') {
      super(error, args[0] as BaseExceptionOptions)
    }

    // Caso 4:
    // (servicio: string, error: unknown, mensaje: string, metadata: Metadata= => void
    else if (args.length === 2 && typeof args[0] === 'string') {
      super(error, {
        modulo: servicio,
        mensaje: args[0],
        metadata: args[1] as Metadata,
      })
    }

    // CASO NO DEFINIDO
    else {
      throw new Error('Método no definido')
    }
  }
}
