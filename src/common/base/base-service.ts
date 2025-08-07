import { LoggerService } from '../../core/logger'
import {
  DatosParticipanteType,
  ParticipanteAuditoria,
} from '../dto/abstract-controller.dto'
import {
  PreconditionFailedException,
  UnauthorizedException,
} from '@nestjs/common'
import { Messages } from '../constants/response-messages'
import { UtilService } from '../lib/util.service'
import { getOrigen } from '../../core/logger/utilities'
import {
  ParamTipoAsignacionCargo,
  ParamTipoParticipanteHR,
} from '../constants/parametro.enum'
import { RealizarAccionComo } from '../../application/correspondencia/hojas-ruta/constant'

interface LogMethodService {
  service: string
  method: string
}

export class BaseService {
  protected logger: LoggerService

  constructor() {
    this.logger = LoggerService.getInstance()
  }

  /**
   * Devuelve el idTipoParticipante (idVentanilla, idGestor, idCargo, idUsuario, etc) con el que se está realizando la acción.
   * - PARTICIPANTE -> CARGO (TITULAR y/o INTERINO, significa que puede tener 2 participaciones de tipo CARGO ACTIVAS, para diferenciarlas utilizamos realizarAccionComo)
   * - PARTICIPANTE -> USUARIO
   * - PARTICIPANTE -> ENTIDAD
   * - PARTICIPANTE -> VENTANILLA
   * - PARTICIPANTE -> GESTOR_CORRESPONDENCIA
   * - PARTICIPANTE -> UNIDAD
   * @param mensaje
   * @param participante
   * @param realizarAccionComo
   * @returns
   */
  obtenerParticipanteAuditoria(
    mensaje: string | undefined,
    participante: ParticipanteAuditoria,
    realizarAccionComo?: RealizarAccionComo
  ): {
    idTipoParticipante: string
    idRegional: string | undefined
    idOrganismo: string | null
    nombreTipo: string
    participanteSeleccionado: DatosParticipanteType
  } {
    const participanteNoExiste = !participante
    if (participanteNoExiste) throw new UnauthorizedException()

    let datosParticipanteSeleccionado: DatosParticipanteType | null = null

    switch (participante.tipo) {
      case ParamTipoParticipanteHR.CARGO: {
        if (realizarAccionComo) {
          const buscarCargoAsignacion = participante.datosParticipante.find(
            (item) => {
              const tipoAsignacion: RealizarAccionComo =
                item.tipoAsignacionCargo === ParamTipoAsignacionCargo.TITULAR
                  ? RealizarAccionComo.TITULAR
                  : RealizarAccionComo.INTERINO

              return tipoAsignacion === realizarAccionComo
            }
          )

          if (buscarCargoAsignacion) {
            datosParticipanteSeleccionado = buscarCargoAsignacion
          }
          if (!datosParticipanteSeleccionado) {
            throw new PreconditionFailedException(
              `Usted ya no cuenta con un cargo asignado como ${realizarAccionComo} ${mensaje || ''}.`
            )
          }
          return {
            idTipoParticipante: datosParticipanteSeleccionado.idTipo,
            idRegional: datosParticipanteSeleccionado.regional,
            idOrganismo: datosParticipanteSeleccionado.organismo || null,
            nombreTipo: datosParticipanteSeleccionado.nombreTipo,
            participanteSeleccionado: datosParticipanteSeleccionado,
          }
        }

        break
      }
      default: {
        break
      }
    }

    if (participante.datosParticipante.length > 1) {
      throw new PreconditionFailedException(
        `Usted cuenta con más de un ${participante.tipo} asignado, debe seleccionar uno ${mensaje}.`
      )
    }

    if (participante.datosParticipante.length === 1) {
      datosParticipanteSeleccionado = participante.datosParticipante[0]
    }

    if (!datosParticipanteSeleccionado) {
      throw new PreconditionFailedException(
        Messages.TIPO_PARTICIPANTE_NOT_FOUND
      )
    }

    return {
      idTipoParticipante: datosParticipanteSeleccionado.idTipo,
      idRegional: datosParticipanteSeleccionado.regional,
      idOrganismo: datosParticipanteSeleccionado.organismo || null,
      nombreTipo: datosParticipanteSeleccionado.nombreTipo,
      participanteSeleccionado: datosParticipanteSeleccionado,
    }
  }

  /**
   * Devuelve el idTipoParticipante (idVentanilla, idGestor, idCargo, idUsuario, etc) con el que se está realizando la acción.
   * - PARTICIPANTE -> CARGO (TITULAR y/o INTERINO, significa que puede tener 2 participaciones de tipo CARGO ACTIVAS, para diferenciarlas utilizamos realizarAccionComo)
   * - PARTICIPANTE -> USUARIO
   * - PARTICIPANTE -> ENTIDAD
   * - PARTICIPANTE -> VENTANILLA
   * - PARTICIPANTE -> GESTOR_CORRESPONDENCIA
   * - PARTICIPANTE -> UNIDAD
   * @param mensaje
   * @param participante
   * @param realizarAccionComo
   * @returns
   */
  obtenerParticipanteAuditoriaSinError(
    mensaje: string | undefined,
    participante: ParticipanteAuditoria,
    realizarAccionComo?: RealizarAccionComo
  ): {
    idTipoParticipante: string
    idRegional: string | undefined
    idOrganismo: string | null
    nombreTipo: string
    participanteSeleccionado: DatosParticipanteType
  } | null {
    const participanteNoExiste = !participante
    if (participanteNoExiste) throw new UnauthorizedException()

    let datosParticipanteSeleccionado: DatosParticipanteType | null = null

    switch (participante.tipo) {
      case ParamTipoParticipanteHR.CARGO: {
        if (realizarAccionComo) {
          const buscarCargoAsignacion = participante.datosParticipante.find(
            (item) => {
              const tipoAsignacion: RealizarAccionComo =
                item.tipoAsignacionCargo === ParamTipoAsignacionCargo.TITULAR
                  ? RealizarAccionComo.TITULAR
                  : RealizarAccionComo.INTERINO

              return tipoAsignacion === realizarAccionComo
            }
          )

          if (buscarCargoAsignacion) {
            datosParticipanteSeleccionado = buscarCargoAsignacion
          }
          if (!datosParticipanteSeleccionado) {
            return null
          }
          return {
            idTipoParticipante: datosParticipanteSeleccionado.idTipo,
            idRegional: datosParticipanteSeleccionado.regional,
            idOrganismo: datosParticipanteSeleccionado.organismo || null,
            nombreTipo: datosParticipanteSeleccionado.nombreTipo,
            participanteSeleccionado: datosParticipanteSeleccionado,
          }
        }

        break
      }
      default: {
        break
      }
    }

    if (participante.datosParticipante.length > 1) {
      return null
    }

    if (participante.datosParticipante.length === 1) {
      datosParticipanteSeleccionado = participante.datosParticipante[0]
    }

    if (!datosParticipanteSeleccionado) {
      return null
    }

    return {
      idTipoParticipante: datosParticipanteSeleccionado.idTipo,
      idRegional: datosParticipanteSeleccionado.regional,
      idOrganismo: datosParticipanteSeleccionado.organismo || null,
      nombreTipo: datosParticipanteSeleccionado.nombreTipo,
      participanteSeleccionado: datosParticipanteSeleccionado,
    }
  }

  logInfo(idData: any, message?: string, print = true, salto: number = 2) {
    const logStr = UtilService.objectToLog(idData)
    const label = (message || '') + (message && logStr ? ' - ' : '')
    const { service, method } = this.getMethodService(salto)
    const mensaje = `[${service}.${method}] ${label}${logStr}`
    if (!print) {
      return mensaje
    }
    this.logger.info(mensaje)
  }

  logError(idData: any, err: any, message?: string) {
    const label = this.logInfo(idData, message, false, 3)
    const error = UtilService.obtenerErrorServicio(err)
    this.logger.error(`${label} => Error: ${error}`)
  }

  logWarning(idData: any, message?: string) {
    const mensaje = this.logInfo(idData, message, false, 3)
    this.logger.warn(mensaje)
  }

  private getMethodService(salto = 2): LogMethodService {
    const noData = { service: BaseService.name, method: '' }
    const origen = getOrigen(String(new Error().stack), salto)
    if (!origen) return noData
    if (!origen.match(/[()\s]/g)) return noData
    const [, data] = origen.split(/\s/)
    const [service, method] = data.split('.')
    if (!method) return noData
    return { service, method }
  }
}
