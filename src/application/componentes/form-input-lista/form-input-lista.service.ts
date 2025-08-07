import { Injectable, PreconditionFailedException } from '@nestjs/common'
import { ConfigFormInputLista, ValorFormInputLista } from './types'
import { BaseService } from '../../../common/base'

@Injectable()
export class FormInputListaService extends BaseService {
  constructor() {
    super()
  }

  armarLista(
    config: ConfigFormInputLista,
    valor: ValorFormInputLista,
    verificarCompRequerido: boolean
  ): ValorFormInputLista {
    const opcionSeleccionadaNoExisteEnConfig = valor?.opcionSeleccionada?.find(
      (item) => !config.opciones.includes(item)
    )

    if (opcionSeleccionadaNoExisteEnConfig) {
      throw new PreconditionFailedException(
        `Las opciones de la lista ${config.label || ''} no coinciden con las opciones originales`
      )
    }

    if (verificarCompRequerido && config.requerido) {
      if (!valor.opcionSeleccionada || !valor) {
        throw new PreconditionFailedException(
          `La lista ${config.label} es requerida`
        )
      }
    }

    if (!valor || !valor.opcionSeleccionada) {
      return {
        opcionSeleccionada: [],
      }
    }

    switch (config.tipo) {
      case 'SELECCION_SIMPLE': {
        const masDeUnaOpcionSeleccionada = valor.opcionSeleccionada.length > 1

        if (masDeUnaOpcionSeleccionada) {
          throw new PreconditionFailedException(
            `Debe seleccionar solo una opción de la lista ${config.label}.`
          )
        }

        break
      }
      case 'SELECCION_MULTIPLE': {
        const opcionesSeleccionadas = valor.opcionSeleccionada.filter(
          (opcion) => opcion
        )

        if (
          (!opcionesSeleccionadas.length ||
            opcionesSeleccionadas.length === 0) &&
          verificarCompRequerido &&
          config.requerido
        ) {
          throw new PreconditionFailedException(
            `Debe seleccionar al menos una opción de la lista ${config.label}.`
          )
        }
        break
      }
    }

    return valor
  }
}
