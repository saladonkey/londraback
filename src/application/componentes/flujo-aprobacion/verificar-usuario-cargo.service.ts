import { Injectable, PreconditionFailedException } from '@nestjs/common'
import { BaseService } from '../../../common/base'
import { EntityManager } from 'typeorm'
import { ParticipanteDocItem } from './types'
import {
  ParamTipoAsignacionCargo,
  ParamTipoParticipanteHR,
} from '../../../common/constants/parametro.enum'
import { UtilService } from '../../../common/lib/util.service'
import { PermisosConfiguracionesService } from '../../admin/permisos-derivacion/service'
import { Messages } from '../../../common/constants/response-messages'
import { ComisionUsuarioService } from '../../admin/organismos/service'
import { UsuarioCargoService } from '../../admin/cargos/service'

@Injectable()
export class VerificarUsuarioCargoService extends BaseService {
  constructor(
    private permisosConfiguracionesServicio: PermisosConfiguracionesService,
    private comisionUsuarioServicio: ComisionUsuarioService,
    private usuarioCargoServicio: UsuarioCargoService
  ) {
    super()
  }

  async verificarUsuarioCargoActivo(
    idUsuario: string,
    idCargo: string,
    mensaje: string,
    transaction?: EntityManager
  ) {
    return await this.usuarioCargoServicio.verificarCargoActivo(
      idUsuario,
      idCargo,
      mensaje,
      transaction
    )
  }

  async verificarParticipantesDocumentoUsuariosCargo(
    participantes: {
      tipo: ParamTipoParticipanteHR
      idTipo: string | undefined
      titulo: string | undefined
      idUsuario: string
      nombre: string
    }[],
    transaction: EntityManager
  ) {
    const valorFlujoAprobacion: ParticipanteDocItem[] = []

    for (const participante of participantes) {
      if (!participante.tipo) {
        throw new PreconditionFailedException(
          'El tipo de participante es requerido'
        )
      }
      if (participante.tipo === ParamTipoParticipanteHR.CARGO) {
        if (!participante.idTipo) {
          throw new PreconditionFailedException(
            `No se encontró el cargo del usuario ${participante.nombre}`
          )
        }

        const existeParticipante = await this.verificarUsuarioCargoActivo(
          participante.idUsuario,
          participante.idTipo,
          'ser parte del flujo de aprobación',
          transaction
        )

        const nombreParticipante = UtilService.armarNombreCompleto(
          existeParticipante.usuario.persona
        )

        valorFlujoAprobacion.push({
          idTipo: existeParticipante.cargo.id,
          tipo: ParamTipoParticipanteHR.CARGO,
          idUsuario: participante.idUsuario,
          nombre: UtilService.capitalizarPrimerasLetras(nombreParticipante),
          titulo: existeParticipante.cargo.nombre,
          cargoInterino:
            existeParticipante.tipoAsignacion ===
            ParamTipoAsignacionCargo.INTERINO,
        })
      }
    }

    return valorFlujoAprobacion
  }

  /**
   * Verificamos que existan los permisos para el flujo de aprobación
   * @param participanteProp Participante propietario del documento.
   * @param valores {ParticipanteDocItem[]} Valores del flujo de aprobación
   */
  async verificarPermisosFlujoAprobacionDocumento(
    participanteProp: {
      idTipo: string
      tipo: ParamTipoParticipanteHR
      nombreTipo: string
      idUsuario: string
    },
    valores: ParticipanteDocItem[]
  ) {
    const comision =
      participanteProp.tipo === ParamTipoParticipanteHR.CARGO
        ? await this.comisionUsuarioServicio.obtenerComisionActiva(
            participanteProp.idUsuario
          )
        : null

    const permisosDerivacion =
      await this.permisosConfiguracionesServicio.opcionesDerivacionPorTipo(
        [participanteProp.idTipo],
        UtilService.obtenerTipoParticipante(participanteProp.tipo),
        participanteProp.idUsuario,
        comision?.idOrganismo
      )

    if (permisosDerivacion.length === 0) {
      throw new PreconditionFailedException(
        `El ${participanteProp.tipo} ${participanteProp.nombreTipo} ${Messages.PERMISOS_NOT_CONFIGURADOS}`
      )
    }

    for (const participante of valores) {
      const tipoParticipanteDerivacion = UtilService.obtenerTipoParticipante(
        participante.tipo
      )

      const derivacionVerificada = permisosDerivacion.find(
        (item) =>
          item.tipo === tipoParticipanteDerivacion &&
          item.idTipo === participante.idTipo
      )

      if (!derivacionVerificada) {
        throw new PreconditionFailedException(
          `Su ${participanteProp.tipo} ${participanteProp.nombreTipo} no tiene permisos para enviar el documento a ${participante.nombre}.`
        )
      }
    }
  }
}
