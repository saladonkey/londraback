import { BadRequestException } from '@nestjs/common'
import { Messages } from '../constants/response-messages'
import {
  SuccessResponseDto,
  SuccessResponseNidoDto,
} from './success-response.dto'
import { Request } from 'express'
import {
  ParamTipoAsignacionCargo,
  ParamTipoParticipanteHR,
} from '../constants/parametro.enum'
import { UsuarioCargoEstado } from '../../application/admin/cargos/constant'
import { CodigosRespuestaLondraEnum, SistemasExternosEnum } from '../constants'

export type ListaCantidadType<T> = [Array<T>, number]

export type DatosParticipanteType = {
  tipo: ParamTipoParticipanteHR
  idTipo: string
  nombreTipo: string // Juan Perez, Ventanilla La Paz
  regional?: string // 1, 2, 3 (id_regional)
  organismo?: string // 1, 2, 3 (id_organismo)
  tipoAsignacionCargo?: ParamTipoAsignacionCargo
  estadoAsignacionCargo?: UsuarioCargoEstado
  esMAE?: boolean
  esInterino?: boolean
}

export type ParticipanteAuditoria = {
  tipo: ParamTipoParticipanteHR
  datosParticipante: DatosParticipanteType[]
}

export abstract class AbstractController {
  makeResponse<T>(data: T, message: string): SuccessResponseDto<T> {
    const body = {
      finalizado: true,
      mensaje: message,
      datos: data,
    }
    return body
  }

  successNido<T>(
    codigoRespuesta: CodigosRespuestaLondraEnum,
    datos: T,
    mensaje: string = 'Tarea completada con éxito'
  ): SuccessResponseNidoDto<T> {
    const body = {
      codigoRespuesta,
      mensaje,
      datos,
    }
    return body
  }

  successListRowsNido<T>(
    codigoRespuesta: CodigosRespuestaLondraEnum,
    datos: ListaCantidadType<T>,
    mensaje: string = 'Tarea completada con éxito'
  ): SuccessResponseNidoDto<{ total: number; filas: Array<T> }> {
    const [filas, total] = datos
    const body = {
      codigoRespuesta,
      mensaje,
      datos: { total, filas },
    }
    return body
  }

  success<T>(
    data: T,
    message = Messages.SUCCESS_DEFAULT
  ): SuccessResponseDto<T> {
    return this.makeResponse(data, message)
  }

  successList<T>(
    data: T,
    message = Messages.SUCCESS_LIST
  ): SuccessResponseDto<T> {
    return this.makeResponse(data, message)
  }

  successUpdate<T>(
    data: T,
    message = Messages.SUCCESS_UPDATE
  ): SuccessResponseDto<T> {
    return this.makeResponse(data, message)
  }

  successDelete<T>(
    data: T,
    message = Messages.SUCCESS_DELETE
  ): SuccessResponseDto<T> {
    return this.makeResponse(data, message)
  }

  successCreate<T>(
    data: T,
    message = Messages.SUCCESS_CREATE
  ): SuccessResponseDto<T> {
    return this.makeResponse(data, message)
  }

  successListRows<T>(
    data: ListaCantidadType<T>,
    message = Messages.SUCCESS_LIST
  ): SuccessResponseDto<{ total: number; filas: Array<T> }> {
    const [filas, total] = data
    return this.makeResponse({ total, filas }, message)
  }

  getUser(req: Request) {
    if (req?.user?.id) {
      return req.user.id
    }
    throw new BadRequestException(
      `Es necesario que esté autenticado para consumir este recurso.`
    )
  }

  getRol(req: Request): string {
    if (req?.user?.idRol) {
      return String(req.user.idRol)
    }
    throw new BadRequestException(
      'Su cuenta no tiene permisos o roles configurados'
    )
  }

  getCiAuditoria(req: Request): string {
    if (req?.user?.ci) {
      return String(req.user.ci)
    }
    throw new BadRequestException(
      'Su cuenta no tiene permisos o roles configurados'
    )
  }

  getParticipante(req: Request): ParticipanteAuditoria {
    if (req?.user?.participante) {
      return req.user.participante
    }
    throw new BadRequestException(
      `Es necesario que sea un participante activo para consumir este recurso.`
    )
  }

  verificaServicioExterno(req: Request, sistema?: SistemasExternosEnum) {
    if (!req.user?.scope) {
      throw new BadRequestException(
        'Debe estar autenticado para realizar esta acción'
      )
    }

    if (sistema && req.user.scope !== sistema) {
      throw new BadRequestException(
        `Su cuenta no tiene los permisos suficientes para realizar esta acción`
      )
    }
  }
}
