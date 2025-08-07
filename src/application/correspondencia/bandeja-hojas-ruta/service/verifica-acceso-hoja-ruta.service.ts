import { ParticipanteAuditoria } from '../../../../common/dto/abstract-controller.dto'
import { BaseService } from '../../../../common/base'
import { EstadoHojaRuta, RealizarAccionComo } from '../../hojas-ruta/constant'
import { Injectable, PreconditionFailedException } from '@nestjs/common'
import { Messages } from '../../../../common/constants/response-messages'
import { ParamTipoParticipanteHR } from '../../../../common/constants/parametro.enum'
import { HojaRutaService } from '../../hojas-ruta/service'
import { CompartirHojaRutaService } from '../../../compartidos/service'
import { HojaRuta } from '../../hojas-ruta/entity'
import { UsuarioCargoService } from '../../../admin/cargos/service'

@Injectable()
export class VerificaAccesoHojaRutaService extends BaseService {
  constructor(
    private compartirHojaRutaServicio: CompartirHojaRutaService,
    private hojaRutaServicio: HojaRutaService,
    private usuarioCargoServicio: UsuarioCargoService
  ) {
    super()
  }

  /**
   * Este método se encarga de identificar si el usuario que esta realizando
   * la petición puede o no acceder a los detalles de una hoja de ruta.
   * @param idHojaRuta
   * @param opciones
   * @param usuarioAuditoria
   * @param participante
   * @param realizarAccionComo
   * @returns
   */
  async verificaAccesoPorIdHojaRuta(
    idHojaRuta: string,
    opciones: {
      mensajeError?: string
    },
    usuarioAuditoria: string,
    participante: ParticipanteAuditoria,
    realizarAccionComo?: RealizarAccionComo
  ) {
    this.logger.debug('///// VERIFICANDO ACCESO A LA HOJA DE RUTA //////', {
      idHojaRuta,
      opciones,
      usuarioAuditoria,
      participante,
      realizarAccionComo,
    })

    const hojaRuta = await this.hojaRutaServicio.buscarHojaRutaPorId(idHojaRuta)
    if (!hojaRuta) {
      throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_FOUND)
    }

    let tienePermiso = false

    // Validaciones en base al CITE
    if (hojaRuta.idCite) {
      tienePermiso = await this.verificarAccesoAHojaRutaConCite(
        ...[hojaRuta, usuarioAuditoria, participante, realizarAccionComo]
      )
    }

    // Validaciones en base al estado de la hoja de ruta (nuevo, en_proceso, etc.)
    if (!hojaRuta.idCite) {
      tienePermiso = await this.verificarAccesoAHojaRutaSinCite(
        ...[hojaRuta, usuarioAuditoria, participante, realizarAccionComo]
      )
    }

    if (!tienePermiso) {
      throw new PreconditionFailedException(
        opciones.mensajeError ||
          'No tiene los permisos suficientes para ver la hoja de ruta'
      )
    }

    this.logger.info(
      '///// VERIFICANDO ACCESO A LA HOJA DE RUTA ////// -> AUTORIZADO'
    )
  }

  private async verificarAccesoAHojaRutaConCite(
    hojaRuta: HojaRuta,
    usuarioAuditoria: string,
    participante: ParticipanteAuditoria,
    realizarAccionComo?: RealizarAccionComo
  ) {
    let tienePermiso = false

    // NIVEL CERO - COMPARTIDO POR OTRO USUARIO (HOJA DE RUTA COMPARTIDA)
    if (!tienePermiso) {
      tienePermiso = await this._verificaCompartido(
        ...[hojaRuta, usuarioAuditoria]
      )
    }

    // 1er NIVEL DE PERMISOS - POR PARTICIPACIÓN EN HOJA DE RUTA
    if (!tienePermiso) {
      tienePermiso = await this._verificaParticipacionHojaRuta(
        ...[hojaRuta, usuarioAuditoria, participante, realizarAccionComo]
      )
    }

    return tienePermiso
  }

  private async verificarAccesoAHojaRutaSinCite(
    hojaRuta: HojaRuta,
    usuarioAuditoria: string,
    participante: ParticipanteAuditoria,
    realizarAccionComo?: RealizarAccionComo
  ) {
    let tienePermiso = false

    if (!tienePermiso) {
      tienePermiso = await this._verificaBorrador(
        ...[hojaRuta, usuarioAuditoria]
      )
    }

    if (!tienePermiso) {
      tienePermiso = await this._verificaPropietario(
        ...[hojaRuta, usuarioAuditoria]
      )
    }

    if (!tienePermiso) {
      tienePermiso = await this._verificaParticipacionHojaRuta(
        ...[hojaRuta, usuarioAuditoria, participante, realizarAccionComo]
      )
    }

    return tienePermiso
  }

  private async _verificaCompartido(
    hojaRuta: HojaRuta,
    usuarioAuditoria: string
  ) {
    this.logger.debug('_verificaCompartido...')

    // HOJA DE RUTA COMPARTIDA
    return await this.compartirHojaRutaServicio.existeHojaRutaCompartida(
      hojaRuta.id,
      usuarioAuditoria
    )
  }

  /**
   * VERIFICAMOS SI EL USUARIO PARTICIPÓ DE LA HOJA DE RUTA
   * @param hojaRuta
   * @param usuarioAuditoria
   * @param participante
   * @param realizarAccionComo
   * @returns
   */
  private async _verificaParticipacionHojaRuta(
    hojaRuta: HojaRuta,
    usuarioAuditoria: string,
    participante: ParticipanteAuditoria,
    realizarAccionComo?: RealizarAccionComo
  ) {
    this.logger.debug('_verificaParticipacionHojaRuta...')

    const idsCargos = await this.usuarioCargoServicio.obtenerTodosCargosUsuario(
      usuarioAuditoria,
      participante.tipo,
      realizarAccionComo
    )

    const hojaRutaParticipante =
      await this.hojaRutaServicio.buscarParticipanteHojaRutaActivo(
        hojaRuta.id,
        {
          tipo: participante.tipo,
          ids:
            participante.tipo === ParamTipoParticipanteHR.CARGO &&
            idsCargos.length > 0
              ? idsCargos
              : participante.datosParticipante.map((item) => item.idTipo),
        },
        usuarioAuditoria
      )

    return !!hojaRutaParticipante
  }

  /**
   * SI LA HOJA DE RUTA ESTA EN ESTADO NUEVO, SOLO EL PROPIETARIO LO PUEDE VER
   * @param hojaRuta
   * @param usuarioAuditoria
   * @returns
   */
  private async _verificaBorrador(
    hojaRuta: HojaRuta,
    usuarioAuditoria: string
  ) {
    this.logger.debug('_verificaBorrador...')
    if (
      hojaRuta.estado === EstadoHojaRuta.NUEVO &&
      hojaRuta.idUsuarioOrigen === usuarioAuditoria
    ) {
      return true
    }

    return await Promise.resolve(false)
  }

  private async _verificaPropietario(
    hojaRuta: HojaRuta,
    usuarioAuditoria: string
  ) {
    this.logger.debug('_verificaPropietario...')
    if (hojaRuta.idUsuarioOrigen === usuarioAuditoria) {
      return true
    }

    return await Promise.resolve(false)
  }
}
