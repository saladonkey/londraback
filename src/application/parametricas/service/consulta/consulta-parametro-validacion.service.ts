import { BaseService } from '../../../../common/base'
import { Inject, Injectable } from '@nestjs/common'
import { ConsultaParametroValidacionRepository } from '../../repository/consulta'
import { PaginacionQueryDto } from '../../../../common/dto/paginacion-query.dto'

@Injectable()
export class ConsultaParametroValidacionService extends BaseService {
  constructor(
    @Inject(ConsultaParametroValidacionRepository)
    private parametroValidacionRepositorio: ConsultaParametroValidacionRepository
  ) {
    super()
  }

  async listar(paginacionQueryDto: PaginacionQueryDto) {
    return await this.parametroValidacionRepositorio.listar(paginacionQueryDto)
  }
}
