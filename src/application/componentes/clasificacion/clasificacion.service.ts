import { Injectable, NotFoundException } from '@nestjs/common'
import { BaseService } from '../../../common/base'
import {
  GrupoParam,
  ParamClasificacion,
} from '../../../common/constants/parametro.enum'
import { ParametroService } from '../../parametricas/service'
import { ClasificacionValorType } from './types'
import { EntityManager } from 'typeorm'

@Injectable()
export class ClasificacionService extends BaseService {
  constructor(private parametroServicio: ParametroService) {
    super()
  }

  /**
   * Armamos el valor del componente CLASIFICACIÓN
   * @param clasificacion {object} Valor del componente clasificación
   * @param transaction
   */
  async armarClasificacionDocumento(
    clasificacion: ParamClasificacion,
    transaction?: EntityManager
  ) {
    if (!clasificacion) return { item: null }

    const grupoParamClasificacion =
      await this.parametroServicio.buscarParametrosPorGrupo(
        GrupoParam.CLASIFICACION,
        transaction
      )

    const paramClasificacion = grupoParamClasificacion.find((item) => {
      return item.codigo === clasificacion
    })

    if (!paramClasificacion)
      throw new NotFoundException('Clasificación no encontrada')

    const valor: ClasificacionValorType = {
      item: {
        codigo: paramClasificacion.codigo as ParamClasificacion,
        nombre: paramClasificacion.nombre,
      },
    }

    return valor
  }

  async listarOpciones() {
    return await this.parametroServicio.buscarParametrosPorGrupo(
      GrupoParam.CLASIFICACION
    )
  }
}
