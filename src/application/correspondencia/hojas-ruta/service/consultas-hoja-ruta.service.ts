import { Injectable } from '@nestjs/common'
import { BaseService } from '../../../../common/base'
import { EstadoHojaRuta, OrigenHojaRuta } from '../constant'
import {
  HojaRutaRepository,
  ParticipanteHojaRutaRepository,
} from '../repository'
import {
  ParamSolicitante,
  ParamTipoParticipanteHR,
} from '../../../../common/constants/parametro.enum'

@Injectable()
export class ConsultasHojaRutaService extends BaseService {
  constructor(
    private hojaRutaRepositorio: HojaRutaRepository,
    private participanteHojaRutaRepositorio: ParticipanteHojaRutaRepository
  ) {
    super()
  }

  async obtenerTotalHojasRutaPorOrigen() {
    return await this.hojaRutaRepositorio.obtenerTotalHojasRutaPorOrigen()
  }

  async obtenerTotalHojasRutaCreadasPorUsuario(idUsuario: string) {
    return await this.hojaRutaRepositorio.obtenerTotalHojasRutaCreadasPorUsuario(
      idUsuario
    )
  }

  async obtenerPendientesPorIdTipoParticipante(
    idsTipoParticipante: string[],
    tipoParticipante: ParamTipoParticipanteHR,
    idUsuario: string
  ) {
    return await this.participanteHojaRutaRepositorio.obtenerPendientesPorIdTipoParticipante(
      idsTipoParticipante,
      tipoParticipante,
      idUsuario
    )
  }

  async obtenerCorrespondenciaAtendidaPorIdTipoParticipante(
    idsTipoParticipante: string[],
    tipoParticipante: ParamTipoParticipanteHR,
    idUsuario: string
  ) {
    return await this.participanteHojaRutaRepositorio.obtenerCorrespondenciaAtendidaPorIdTipoParticipante(
      idsTipoParticipante,
      tipoParticipante,
      idUsuario
    )
  }

  async obtenerTotalHojasRutaPorVentanilla(
    idVentanilla: string,
    origen: OrigenHojaRuta[],
    usuarioAuditoria: string
  ) {
    return await this.hojaRutaRepositorio.obtenerTotalHojasRutaCreadasPorVentanilla(
      idVentanilla,
      origen,
      usuarioAuditoria
    )
  }

  async obtenerTotalHojasRuta(
    origen: OrigenHojaRuta[],
    estados: EstadoHojaRuta[],
    idRegional?: string
  ) {
    return await this.hojaRutaRepositorio.obtenerTotalHojasRuta(
      origen,
      estados,
      idRegional
    )
  }

  async obtenerTotalHojasRutaPorSolicitante(
    solicitantes: ParamSolicitante[],
    origen: OrigenHojaRuta[],
    usuarioAuditoria: string
  ) {
    return await this.hojaRutaRepositorio.obtenerTotalHojasRutaPorUsuarioVentanilla(
      solicitantes,
      origen,
      usuarioAuditoria
    )
  }
}
