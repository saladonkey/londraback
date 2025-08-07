import { Injectable } from '@nestjs/common'
import { BaseService } from '../../../../common/base'
import { SolicitudesExternasSalidaRepository } from '../repository/solicitudes-externas-salida.repository'
import { EntityManager } from 'typeorm'

@Injectable()
export class SolicitudExternaSalienteService extends BaseService {
  constructor(
    private solicitudesExternasSalidaRepository: SolicitudesExternasSalidaRepository
  ) {
    super()
  }

  async obtenerSolicitudExternaPorIdTransaccion(idTransaccion: string) {
    return await this.solicitudesExternasSalidaRepository.buscarPorTransaccion(
      idTransaccion
    )
  }

  async obtenerDocumentoSolicitudExternaPorIdTransaccion(
    idTransaccion: string
  ) {
    return await this.solicitudesExternasSalidaRepository.buscarDocumentoPorTransaccion(
      idTransaccion
    )
  }

  async actualizarPendientesGestor(
    idHojaRuta: string,
    idGestorSalida: string,
    estaConGestor: boolean,
    transaccion: EntityManager
  ) {
    return await this.solicitudesExternasSalidaRepository.actualizarPendientesGestor(
      idHojaRuta,
      idGestorSalida,
      estaConGestor,
      transaccion
    )
  }
}
