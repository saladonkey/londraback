import { BaseService } from '../../../../common/base'
import { Inject, Injectable } from '@nestjs/common'
import {
  ListaPrioriodadDerivacionDto,
  PaginacionQueryDto,
} from '../../../../common/dto/paginacion-query.dto'
import { ConsultaParametroRepository } from '../../repository/consulta'
import { GrupoParam } from '../../../../common/constants/parametro.enum'

@Injectable()
export class ConsultaParametroService extends BaseService {
  constructor(
    @Inject(ConsultaParametroRepository)
    private consultaParametroRepositorio: ConsultaParametroRepository
  ) {
    super()
  }

  async listar(paginacionQueryDto: PaginacionQueryDto) {
    return await this.consultaParametroRepositorio.listar(paginacionQueryDto)
  }

  async listarPrioridadDerivacion(grupoParametro: string) {
    const [rows, count] =
      await this.consultaParametroRepositorio.listarPrioridadDerivacion(
        grupoParametro
      )
    const result = rows.map((item) => {
      return {
        key: `${item.codigo}-${item.nombre}`,
        value: item.codigo,
        label: item.nombre,
        descripcion: item.descripcion,
      }
    })

    const respuestaPaginada: [ListaPrioriodadDerivacionDto[], number] = [
      result,
      count,
    ]
    return respuestaPaginada
  }

  async listarPorGrupo(grupo: string) {
    if (grupo === GrupoParam.COLOR_REGIONAL) {
      const resultado =
        await this.consultaParametroRepositorio.listarPorGrupo(grupo)
      return resultado
    }
    return await this.consultaParametroRepositorio.listarPorGrupo(grupo)
  }
}
