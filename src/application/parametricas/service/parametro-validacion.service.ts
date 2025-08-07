import { BaseService } from '../../../common/base'
import { Inject, Injectable, NotFoundException } from '@nestjs/common'
import { ParametroValidacionRepository } from '../repository'
import { ActualizarParametroValidacionDto } from '../dto'
import { Messages } from '../../../common/constants/response-messages'
import { ConsultaParametroValidacionRepository } from '../repository/consulta'

@Injectable()
export class ParametroValidacionService extends BaseService {
  constructor(
    @Inject(ParametroValidacionRepository)
    private parametroValidacionRepositorio: ParametroValidacionRepository,

    @Inject(ConsultaParametroValidacionRepository)
    private consultaParametroValidacionRepositorio: ConsultaParametroValidacionRepository
  ) {
    super()
  }

  async actualizarParametro(
    id: string,
    parametroDto: ActualizarParametroValidacionDto,
    usuarioAuditoria: string
  ) {
    const parametro =
      await this.consultaParametroValidacionRepositorio.buscarPorId(id)

    if (!parametro) {
      throw new NotFoundException(Messages.EXCEPTION_DEFAULT)
    }

    await this.parametroValidacionRepositorio.actualizar(
      id,
      parametroDto,
      usuarioAuditoria
    )
  }
}
