import { Injectable, PreconditionFailedException } from '@nestjs/common'
import { BaseService } from '../../../common/base'
import {
  ConfigFormInputTexto,
  TipoTextoEnum,
  ValorFormInputTexto,
} from './types'
import { correoLista } from '../../../common/validation/correo-lista.validator'

@Injectable()
export class FormInputTextoService extends BaseService {
  constructor() {
    super()
  }

  armarTexto(
    config: ConfigFormInputTexto,
    valor: ValorFormInputTexto,
    verificarCompRequerido: boolean
  ): ValorFormInputTexto {
    if (
      verificarCompRequerido &&
      config.requerido &&
      (!valor || valor.trim().length === 0)
    ) {
      throw new PreconditionFailedException(
        `El campo de texto ${config.label || ''} es requerido`
      )
    }

    if (valor.trim().length === 0) return valor

    switch (config.tipo) {
      case TipoTextoEnum.TEXTO: {
        if (valor && !this.verificarQueSeaSoloTexto(valor)) {
          throw new PreconditionFailedException(
            `El campo ${config.label} solo puede contener letras`
          )
        }
        break
      }
      case TipoTextoEnum.NUMERO: {
        if (valor && !this.verificarQueSeaSoloNumeros(valor)) {
          throw new PreconditionFailedException(
            `El campo ${config.label} solo puede contener números`
          )
        }
        break
      }
      case TipoTextoEnum.TEXTO_ALFANUMERICO: {
        if (valor && !this.verificarQueSeaTextoAlfanumerico(valor)) {
          throw new PreconditionFailedException(
            `El campo ${config.label} solo puede contener letras y números`
          )
        }
        break
      }
      case TipoTextoEnum.HORA: {
        if (valor && !this.verificarQueSeaHoraValida(valor)) {
          throw new PreconditionFailedException(
            `El campo ${config.label} debe tener el formato hh:mm`
          )
        }
        break
      }
      case TipoTextoEnum.CORREO_ELECTRONICO: {
        // Verificar los dominios
        correoLista(valor)
        if (valor && !this.verificarQueSeaCorreoElectronico(valor)) {
          throw new PreconditionFailedException(
            `El correo ingresado ${config.label || ''} no es un correo valido.
              `
          )
        }
        break
      }
      case TipoTextoEnum.NUMERO_CON_DECIMAL: {
        if (valor && !this.verificarQueSeaNumeroConDecimal(valor)) {
          throw new PreconditionFailedException(
            `El campo ${config.label} debe contener un número decimal válido con uno o dos dígitos después del punto decimal. (Ej. 10.2, 3.14)`
          )
        }
      }
    }

    return valor
  }

  verificarQueSeaNumeroConDecimal(valor: string): boolean {
    const regex = new RegExp(/^\d+[.,]\d{1,2}$/)
    return regex.test(valor)
  }

  verificarQueSeaCorreoElectronico(valor: string): boolean {
    const regex = new RegExp(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)
    return regex.test(valor)
  }

  verificarQueSeaHoraValida(valor: string): boolean {
    const regex = new RegExp(/^(0[0-9]|1[0-9]|2[0-3]):[0-5][0-9]$/)
    return regex.test(valor)
  }

  verificarQueSeaTextoAlfanumerico(valor: string): boolean {
    const regex = new RegExp(/^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑüÜ\s.,!?¿¡:;()"'°+-]*$/)
    return regex.test(valor)
  }

  verificarQueSeaSoloTexto(valor: string): boolean {
    const regex = new RegExp(/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s.,!?¿¡:;()"'°+-]*$/)
    return regex.test(valor)
  }

  verificarQueSeaSoloNumeros(valor: string): boolean {
    const regex = new RegExp(/^[0-9]*$/)
    return regex.test(valor)
  }
}
