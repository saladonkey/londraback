import { Injectable } from '@nestjs/common'
import { BaseService } from '../../../../common/base'
import { ValorCiteDto } from '../../../correspondencia/documentos/dto/crear-documento.dto'
import {
  VALOR_CITE_DOCUMENTO,
  VALOR_CITE_HOJA_RUTA,
  VALOR_CODIGO,
  VALOR_FECHA,
  ValorCite,
} from '../types'

@Injectable()
export class CompCiteService extends BaseService {
  constructor() {
    super()
  }

  /**
   * Armamos el valor del componente CITE
   * @param compCite {object} Valor del componente CITE
   */
  armarCite(compCite?: ValorCiteDto) {
    let valorComponente: ValorCite
    if (compCite) {
      valorComponente = {
        hojaRuta: compCite.hojaRuta || VALOR_CITE_HOJA_RUTA,
        cite: compCite.cite || VALOR_CITE_DOCUMENTO,
        fecha: compCite.fecha || VALOR_FECHA,
        codigo: compCite.codigo || VALOR_CODIGO,
      }
    } else {
      valorComponente = {
        cite: VALOR_CITE_DOCUMENTO,
        hojaRuta: VALOR_CITE_HOJA_RUTA,
        fecha: VALOR_FECHA,
        codigo: VALOR_CODIGO,
      }
    }
    return valorComponente
  }
}
