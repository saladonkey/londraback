import { BaseService } from '../../../../common/base'
import { Inject, Injectable } from '@nestjs/common'
import { SolicitudesExternasEntradaRepository } from '../repository/solicitudes-externas-entrada.repository'
import { SolicitudesExternasEntrada } from '../entity'
import { EntityManager } from 'typeorm'

@Injectable()
export class SolicitudExternaEntradaService extends BaseService {
  constructor(
    @Inject(SolicitudesExternasEntradaRepository)
    private solicitudExternaEntradaRepositorio: SolicitudesExternasEntradaRepository
  ) {
    super()
  }

  runTransaction<E>(op: (entityManager: EntityManager) => Promise<E>) {
    return this.solicitudExternaEntradaRepositorio.runTransaction(op)
  }

  async crearSolicitudExternaEntrada(
    datos: Partial<SolicitudesExternasEntrada>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    return await this.solicitudExternaEntradaRepositorio.crear(
      datos,
      usuarioAuditoria,
      transaction
    )
  }

  async actualizarSolicitudExternaEntrada(
    id: string,
    datos: Partial<SolicitudesExternasEntrada>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    return await this.solicitudExternaEntradaRepositorio.actualizar(
      id,
      datos,
      usuarioAuditoria,
      transaction
    )
  }

  async buscarPorIdTransaccion(idTransaccion: string) {
    return await this.solicitudExternaEntradaRepositorio.buscarPorTransaccion(
      idTransaccion
    )
  }

  async buscarPorIdHojaRuta(idHojaRuta: string) {
    return await this.solicitudExternaEntradaRepositorio.buscarPorHojaRuta(
      idHojaRuta
    )
  }

  async buscarPorCiteDocumento(citeDoc: string) {
    return await this.solicitudExternaEntradaRepositorio.buscarPorDocumento(
      citeDoc
    )
  }
}
