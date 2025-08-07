import { Injectable } from '@nestjs/common'
import { BaseService } from '../../../common/base'
import { DestinatarioService } from '../../admin/destinatarios/service'
import { FiltrosDestinatarioDto } from '../../admin/destinatarios/dto/filtro-destinatario.dto'

@Injectable()
export class ListaContactosService extends BaseService {
  constructor(private destinatarioServicio: DestinatarioService) {
    super()
  }

  async listarContactos(query: FiltrosDestinatarioDto) {
    return await this.destinatarioServicio.listarTodosDestinatarios(query)
  }
}
