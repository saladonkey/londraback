import { Injectable, PreconditionFailedException } from '@nestjs/common'
import { BaseService } from '../../../common/base'
import {
  CamposRequeridosParticipanteDoc,
  ConfiguracionDocumentoMasivoType,
  ParticipanteDocMasivoItem,
  ValorDocumentoMasivoType,
} from './types'
import { EntityManager } from 'typeorm'
import {
  ParamTipoAsignacionCargo,
  ParamTipoParticipanteHR,
  ParamTipoPlantilla,
} from '../../../common/constants/parametro.enum'
import { UtilService } from '../../../common/lib/util.service'
import { TipoCreacionDocumento } from '../../correspondencia/documentos/constant'
import { VerificarUsuarioCargoService } from '../flujo-aprobacion'

@Injectable()
export class DocumentoMasivoService extends BaseService {
  constructor(
    private verificarUsuarioCargoServicio: VerificarUsuarioCargoService
  ) {
    super()
  }

  /**
   * Verificamos y obtenemos el valor del componente de documento masivo
   * @param compRestrictivos Indica si se deben verificar los componentes, (si el formulario es restrictivo)
   * @param tipoPlantilla
   * @param valorDocumentoMasivo Valores del componente documento masivo
   * @param origenCreacionDocumento Origen de creación del documento ASOCIACIÓN | NUEVO
   * @param config Configuración del componente documento masivo
   * @param propietarioDocumento Propietario del documento
   * @param transaction
   */
  async obtenerValorDocumentoMasivo(
    compRestrictivos: boolean,
    tipoPlantilla: ParamTipoPlantilla,
    valorDocumentoMasivo: ValorDocumentoMasivoType,
    origenCreacionDocumento: TipoCreacionDocumento,
    config: ConfiguracionDocumentoMasivoType,
    propietarioDocumento: {
      tipo: ParamTipoParticipanteHR
      idTipo: string
      nombreTipo: string
      idUsuario: string
    },
    transaction: EntityManager
  ) {
    const componenteRequerido =
      tipoPlantilla === ParamTipoPlantilla.INTERNO_MASIVO

    if (
      componenteRequerido &&
      (!valorDocumentoMasivo || !valorDocumentoMasivo.enviarMasivo)
    ) {
      throw new PreconditionFailedException(
        'El componente de documento masivo es requerido.'
      )
    }

    if (
      origenCreacionDocumento === TipoCreacionDocumento.ASOCIACION &&
      valorDocumentoMasivo.enviarMasivo
    ) {
      throw new PreconditionFailedException(
        'No se puede crear un documento con el componente "documento masivo" en una asociación a una hoja de ruta.'
      )
    }

    if (!valorDocumentoMasivo.enviarMasivo) {
      return {
        de: [],
        via: [],
        para: [],
        enviarMasivo: false,
      }
    }

    if (!valorDocumentoMasivo) {
      throw new PreconditionFailedException(
        'No se pudo encontrar el componente de documento masivo.'
      )
    }

    this.verificarParticipanteRepetidos([
      ...(valorDocumentoMasivo.de && valorDocumentoMasivo.de?.length > 0
        ? valorDocumentoMasivo.de
        : []),
      ...(valorDocumentoMasivo.via && valorDocumentoMasivo.via?.length > 0
        ? valorDocumentoMasivo.via
        : []),
      ...(valorDocumentoMasivo.via && valorDocumentoMasivo.para?.length > 0
        ? valorDocumentoMasivo.para
        : []),
    ])

    // verificamos la información en cada item DE VIA PARA
    if (valorDocumentoMasivo.de && valorDocumentoMasivo.de.length > 0) {
      this.verificarValoresParticipantesItem(valorDocumentoMasivo.de)
    }

    if (valorDocumentoMasivo.via && valorDocumentoMasivo.via.length > 0) {
      this.verificarValoresParticipantesItem(valorDocumentoMasivo.via)
      await this.verificarUsuarioCargoServicio.verificarPermisosFlujoAprobacionDocumento(
        propietarioDocumento,
        valorDocumentoMasivo.via
      )
    }

    if (valorDocumentoMasivo.para && valorDocumentoMasivo.para.length > 0) {
      this.verificarValoresParticipantesItem(valorDocumentoMasivo.para)
      await this.verificarUsuarioCargoServicio.verificarPermisosFlujoAprobacionDocumento(
        propietarioDocumento,
        valorDocumentoMasivo.para
      )
    }

    if (
      (!valorDocumentoMasivo.de || valorDocumentoMasivo.de?.length === 0) &&
      config.de &&
      config.requerido?.de &&
      compRestrictivos
    ) {
      throw new PreconditionFailedException(
        'El campo DE en documento masivo es requerido.'
      )
    }

    if (
      (!valorDocumentoMasivo.via || valorDocumentoMasivo?.via.length === 0) &&
      config.via &&
      config.requerido?.via &&
      compRestrictivos
    ) {
      throw new PreconditionFailedException(
        'El campo VIA en documento masivo es requerido.'
      )
    }

    if (
      (!valorDocumentoMasivo.para || valorDocumentoMasivo?.para.length === 0) &&
      config.para &&
      compRestrictivos &&
      config.requerido?.de
    ) {
      throw new PreconditionFailedException(
        `El campo PARA en documento masivo es requerido.`
      )
    }

    const valorFlujoAprobacionInvisibleGuardar: ValorDocumentoMasivoType =
      await this.armarValorDocumentoMasivo(valorDocumentoMasivo, transaction)

    return valorFlujoAprobacionInvisibleGuardar
  }

  /**
   * Armamos el valor del componente de documento masivo
   * @param valores {DestinatarioDerivacionDto[]} Valores del componente documento masivo
   * @param transaction {EntityManager} Transacción
   */
  private async armarValorDocumentoMasivo(
    valores: ValorDocumentoMasivoType,
    transaction: EntityManager
  ) {
    const valorDocumentoMasivo: ValorDocumentoMasivoType = {
      de: [],
      via: [],
      para: [],
      enviarMasivo: valores.enviarMasivo,
    }

    if (!valores.enviarMasivo) {
      return valorDocumentoMasivo
    }

    if (valores.de && valores.de?.length > 0) {
      valorDocumentoMasivo.de =
        await this.verificarParticipantesDocumentoMasivo(
          valores.de,
          transaction
        )
    }
    if (valores.via && valores.via.length > 0) {
      valorDocumentoMasivo.via =
        await this.verificarParticipantesDocumentoMasivo(
          valores.via,
          transaction
        )
    }

    if (valores.para && valores.para.length > 0) {
      valorDocumentoMasivo.para =
        await this.verificarParticipantesDocumentoMasivo(
          valores.para,
          transaction
        )
    }
    return valorDocumentoMasivo
  }

  /**
   * Verificamos los datos necesarios de un usuario participante para el documento
   * @param participantes {ParticipanteDocMasivoItem[]} Participantes del documento
   * @param transaction {EntityManager} Transacción
   */
  private async verificarParticipantesDocumentoMasivo(
    participantes: ParticipanteDocMasivoItem[],
    transaction?: EntityManager
  ) {
    const valorFlujoAprobacion: ParticipanteDocMasivoItem[] = []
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

        const existeParticipante =
          await this.verificarUsuarioCargoServicio.verificarUsuarioCargoActivo(
            participante.idUsuario,
            participante.idTipo,
            'enviar masivamente',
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
   * @param items {ParticipanteDocMasivoItem[]} Participantes del documento
   */
  private verificarValoresParticipantesItem(
    items: ParticipanteDocMasivoItem[]
  ) {
    for (const item of items) {
      const camposPresentes = CamposRequeridosParticipanteDoc.every(
        (campos) => campos in item
      )
      if (!camposPresentes) {
        throw new PreconditionFailedException(
          'Existen errores de validación en el componente documento masivo.'
        )
      }
    }
  }

  private verificarParticipanteRepetidos(
    participantes: ParticipanteDocMasivoItem[]
  ) {
    const participantesRepetidos = participantes.filter(
      (participante, index, self) =>
        index !==
        self.findIndex(
          (t) =>
            (t.idTipo === participante.idTipo &&
              t.tipo === participante.tipo) ||
            t.idUsuario === participante.idUsuario
        )
    )

    if (participantesRepetidos.length > 0) {
      throw new PreconditionFailedException(
        'Existen participantes repetidos en el componente documento masivo.'
      )
    }
  }
}
