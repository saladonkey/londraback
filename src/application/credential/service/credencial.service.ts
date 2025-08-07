import { BaseService } from '../../../common/base'
import { Inject, Injectable, PreconditionFailedException } from '@nestjs/common'
import { EntidadService } from '../../admin/entidades/service'

@Injectable()
export class CredencialService extends BaseService {
  constructor(
    @Inject(EntidadService)
    private entidadService: EntidadService
  ) {
    super()
  }

  async obtenerIdGoboBoParaEntidadCero() {
    const entidad = await this.entidadService.buscarPerfilEntidad()
    if (!entidad.idEntidadGobBo) {
      throw new PreconditionFailedException(
        'La entidad no tiene identificador del Gob.bo'
      )
    }

    return entidad.idEntidadGobBo
  }
}
