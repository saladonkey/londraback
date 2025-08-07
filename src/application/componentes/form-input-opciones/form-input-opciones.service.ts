import { Injectable, PreconditionFailedException } from '@nestjs/common'
import { BaseService } from '../../../common/base'
import {
  ConfigFormInputOpciones,
  TipoInputOpciones,
  ValorFormInputOpciones,
} from './types'

@Injectable()
export class FormInputOpcionesService extends BaseService {
  constructor() {
    super()
  }

  armarOpciones(
    config: ConfigFormInputOpciones,
    valor: ValorFormInputOpciones,
    verificarCompRequerido: boolean
  ): ValorFormInputOpciones {
    if (verificarCompRequerido && config.requerido) {
      if (!valor || !valor.opcionSeleccionada) {
        throw new PreconditionFailedException(
          `Debe seleccionar una opción ${config.label || ''} el campo es requerido`
        )
      }

      const opcionSeleccionada = config.opciones?.find(
        (opcion) => opcion === valor.opcionSeleccionada.find((opcion) => opcion)
      )

      if (!opcionSeleccionada) {
        throw new PreconditionFailedException(
          `Debe seleccionar una opción ${config.label || ''} el campo es requerido`
        )
      }
    }

    if (valor?.opcionSeleccionada?.length > 0) {
      // VERIFICAMOS QUE LAS OPCIONES SELECCIONADAS SEAN VALIDAS
      const opcionesValidas = valor.opcionSeleccionada.filter((opcion) => {
        return config.opciones.includes(opcion)
      })

      if (opcionesValidas.length !== valor.opcionSeleccionada.length) {
        throw new PreconditionFailedException(
          `Las opciones seleccionadas ${config.label || ''} no son válidas`
        )
      }
    }

    if (!valor || !valor.opcionSeleccionada) {
      return { opcionSeleccionada: [] }
    }

    switch (config.tipo) {
      case TipoInputOpciones.SELECCION_UNICA: {
        if (valor?.opcionSeleccionada?.length > 1) {
          throw new PreconditionFailedException(
            `Debe seleccionar solo una opción ${config.label}`
          )
        }
        break
      }
      case TipoInputOpciones.SELECCION_MULTIPLE: {
        if (
          (!valor ||
            !valor.opcionSeleccionada ||
            valor?.opcionSeleccionada?.length === 0) &&
          verificarCompRequerido &&
          config.requerido
        ) {
          throw new PreconditionFailedException(
            `Debe seleccionar al menos una opción ${config.label || ''}`
          )
        }
        break
      }
    }

    if (valor?.opcionSeleccionada && !Array.isArray(valor.opcionSeleccionada)) {
      throw new PreconditionFailedException(
        `Existen errores de formato en el campo ${config.label || ''} de opciones`
      )
    }

    return valor
  }
}
