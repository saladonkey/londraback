import { ParticipanteAuditoria } from '../../../../common/dto/abstract-controller.dto'
import { BaseService } from '../../../../common/base'
import { OrigenHojaRuta, RealizarAccionComo } from '../../hojas-ruta/constant'
import { Injectable, PreconditionFailedException } from '@nestjs/common'
import { Messages } from '../../../../common/constants/response-messages'
import { Documento } from '../../documentos/entity'
import { DocumentoService } from '../../documentos/service'
import { PermisoDocumentosService } from '../../../admin/permisos-documentos/service'
import {
  ParamClasificacion,
  ParamTipoCargo,
  ParamTipoParticipanteHR,
} from '../../../../common/constants/parametro.enum'
import { EstadoRevision } from '../../revisiones-doc/contant'
import { UsuarioCargoEstado } from '../../../admin/cargos/constant'
import { UsuarioCargoService } from '../../../admin/cargos/service'
import { OrganismoService } from '../../../admin/organismos/service'
import { HojaRutaService } from '../../hojas-ruta/service'
import { DerivacionService } from '../../derivaciones/service'
import { EstadoDocumento } from '../../documentos/constant'
import {
  CompartirDocumentoService,
  CompartirHojaRutaService,
} from '../../../compartidos/service'

@Injectable()
export class VerificaAccesoDocumentoService extends BaseService {
  constructor(
    private documentoServicio: DocumentoService,
    private compartirDocumentoServicio: CompartirDocumentoService,
    private compartirHojaRutaServicio: CompartirHojaRutaService,
    private permisoDocumentoServicio: PermisoDocumentosService,
    private usuarioCargoServicio: UsuarioCargoService,
    private organismoServicio: OrganismoService,
    private hojaRutaServicio: HojaRutaService,
    private derivacionServicio: DerivacionService
  ) {
    super()
  }

  /**
   * Este método se encarga de identificar si el usuario que esta realizando
   * la petición puede o no acceder a los detalles de un documento.
   * @param idDocumento
   * @param opciones
   * @param usuarioAuditoria
   * @param participante
   * @param realizarAccionComo
   * @returns
   */
  async verificaAccesoPorIdDocumento(
    idDocumento: string,
    opciones: {
      mensajeError?: string
    },
    usuarioAuditoria: string,
    participante: ParticipanteAuditoria,
    realizarAccionComo?: RealizarAccionComo
  ) {
    this.logger.debug('///// VERIFICANDO ACCESO AL DOCUMENTO //////', {
      idDocumento,
      opciones,
      usuarioAuditoria,
      participante,
      realizarAccionComo,
    })

    const documento =
      await this.documentoServicio.obtenerDocumentoParaGenerarPDF(idDocumento)

    if (!documento) {
      throw new PreconditionFailedException(Messages.DOCUMENTO_NOT_FOUND)
    }

    let tienePermiso = false

    // Validaciones en base al CITE
    if (documento.idCite) {
      tienePermiso = await this.verificarAccesoADocumentoConCite(
        ...[documento, usuarioAuditoria, participante, realizarAccionComo]
      )
    }

    // Validaciones en base al estado del documento (borrador, observado, en_revision, etc.)
    if (!documento.idCite) {
      tienePermiso = await this.verificarAccesoADocumentoSinCite(
        ...[documento, usuarioAuditoria, participante]
      )
    }

    if (!tienePermiso) {
      throw new PreconditionFailedException(
        opciones.mensajeError ||
          'No tiene los permisos suficientes para ver este documento'
      )
    }

    this.logger.debug(
      '///// VERIFICANDO ACCESO AL DOCUMENTO ////// -> AUTORIZADO'
    )

    return documento
  }

  private async verificarAccesoADocumentoConCite(
    documento: Documento,
    usuarioAuditoria: string,
    participante: ParticipanteAuditoria,
    realizarAccionComo?: RealizarAccionComo
  ) {
    let tienePermiso = false

    // NIVEL MAE
    if (!tienePermiso) {
      tienePermiso = await this._verificaMAE(
        ...[participante, realizarAccionComo]
      )
    }

    // NIVEL CERO - COMPARTIDO POR OTRO USUARIO (DOCUMENTO COMPARTIDO - HOJA DE RUTA COMPARTIDA)
    if (!tienePermiso) {
      tienePermiso = await this._verificaCompartido(
        ...[documento, usuarioAuditoria]
      )
    }

    // 1er NIVEL DE PERMISOS - COMPARTIDOS POR EL ADMIN
    if (!tienePermiso) {
      tienePermiso = await this._verificaPermisoDocumento(
        ...[documento, usuarioAuditoria, participante, realizarAccionComo]
      )
    }

    // 2do NIVEL DE PERMISOS - POR CLASIFICACIÓN
    if (!tienePermiso) {
      tienePermiso = await this._verificaClasificacion(
        ...[documento, usuarioAuditoria, participante, realizarAccionComo]
      )
    }

    // 3er NIVEL DE PERMISOS - POR ORGANIGRAMA (JEFE DE UNIDAD)
    if (!tienePermiso) {
      tienePermiso = await this._verificaOrganigrama(
        ...[documento, usuarioAuditoria, participante, realizarAccionComo]
      )
    }

    // 4to NIVEL DE PERMISOS - POR PARTICIPACIÓN EN HOJA DE RUTA
    if (!tienePermiso) {
      tienePermiso = await this._verificaParticipacionHojaRuta(
        ...[documento, usuarioAuditoria, participante, realizarAccionComo]
      )
    }

    return tienePermiso
  }

  private async verificarAccesoADocumentoSinCite(
    documento: Documento,
    usuarioAuditoria: string,
    participante: ParticipanteAuditoria
  ) {
    let tienePermiso = false

    if (!tienePermiso) {
      tienePermiso = await this._verificaBorrador(
        ...[documento, usuarioAuditoria, participante]
      )
    }

    if (!tienePermiso) {
      tienePermiso = await this._verificaRevision(
        ...[documento, usuarioAuditoria]
      )
    }

    if (!tienePermiso) {
      tienePermiso = await this._verificaPropietario(
        ...[documento, usuarioAuditoria]
      )
    }

    return tienePermiso
  }

  private async _verificaMAE(
    participante: ParticipanteAuditoria,
    realizarAccionComo?: RealizarAccionComo
  ) {
    this.logger.debug('_verificaMAE...')
    const participanteAuditoriaElegido =
      this.obtenerParticipanteAuditoriaSinError(
        'para ver el documento',
        participante,
        realizarAccionComo
      )

    if (
      participanteAuditoriaElegido &&
      participanteAuditoriaElegido.participanteSeleccionado?.esMAE
    ) {
      return true
    }

    return await Promise.resolve(false)
  }

  private async _verificaCompartido(
    documento: Documento,
    usuarioAuditoria: string
  ) {
    this.logger.debug('_verificaCompartido...')

    // DOCUMENTO COMPARTIDO
    const existeDocumentoCompartido =
      await this.compartirDocumentoServicio.existeDocumentoCompartido(
        documento.id,
        usuarioAuditoria
      )
    if (existeDocumentoCompartido) {
      return true
    }

    // HOJA DE RUTA COMPARTIDA
    return await this.compartirHojaRutaServicio.existeHojaRutaCompartida(
      documento.hojaRutaDoc?.idHojaRuta,
      usuarioAuditoria
    )
  }

  private async _verificaPermisoDocumento(
    documento: Documento,
    usuarioAuditoria: string,
    participante: ParticipanteAuditoria,
    realizarAccionComo?: RealizarAccionComo
  ) {
    this.logger.debug('_verificaPermisoDocumento...')
    const participanteSeleccionadoAuditoria =
      this.obtenerParticipanteAuditoriaSinError(
        'para ver el documento',
        participante,
        realizarAccionComo
      )

    // INI - movido desde PermisosDocumentoService.verficarPermisosConfigurados
    const permisos =
      await this.permisoDocumentoServicio.listarPermisosParaFiltros(
        usuarioAuditoria,
        participanteSeleccionadoAuditoria?.idOrganismo || '0'
      )

    const documentoId = documento.id || ''
    const idOrganismo = documento.idOrganismo || ''
    const idPlantillaDocumento =
      documento?.plantillaDoc?.datosPlantilla.id || ''
    const clasificacionDocumento = documento?.resumen?.clasificacion || ''
    const idUsuarioPropietario = documento.idUsuarioPropietario

    if (permisos.idDocumentos.includes(documentoId)) {
      return true
    }

    for (const permiso of permisos.permisos) {
      const {
        idPlantillas,
        idUnidadesDestino = [],
        tipoDocumentos,
        idUsuarioDestino,
      } = permiso

      const idOrganismoEnUnidadesDestino =
        idUnidadesDestino?.includes(idOrganismo)
      const idPlantillasNoVacio = idPlantillas.length > 0
      const idPlantillaEnIdPlantillas =
        idPlantillas.includes(idPlantillaDocumento)
      const clasificacionEnTipoDocumentos = tipoDocumentos.includes(
        clasificacionDocumento
      )
      const idUsuarioDestinoCoincide = idUsuarioDestino === idUsuarioPropietario

      const tienePermiso =
        (idOrganismoEnUnidadesDestino || idUsuarioDestinoCoincide) &&
        clasificacionEnTipoDocumentos &&
        (idPlantillasNoVacio ? idPlantillaEnIdPlantillas : true)

      if (tienePermiso) {
        return true
      }
    }

    return false
    // FIN - movido
  }

  private async _verificaClasificacion(
    documento: Documento,
    usuarioAuditoria: string,
    participante: ParticipanteAuditoria,
    realizarAccionComo?: RealizarAccionComo
  ) {
    this.logger.debug('_verificaClasificacion...')
    const participanteAuditoriaElegido =
      this.obtenerParticipanteAuditoriaSinError(
        'para ver el documento',
        participante,
        realizarAccionComo
      )

    if (
      participanteAuditoriaElegido &&
      participanteAuditoriaElegido.participanteSeleccionado.esMAE
    ) {
      return true
    }

    if (
      documento.resumen?.clasificacion === ParamClasificacion.PUBLICO &&
      documento.cite
    ) {
      return true
    }

    if (
      documento.resumen?.clasificacion === ParamClasificacion.SECRETO &&
      documento.cite
    ) {
      if (
        participanteAuditoriaElegido &&
        participanteAuditoriaElegido.participanteSeleccionado.esMAE
      ) {
        return true
      }
    }

    if (
      documento.resumen?.clasificacion === ParamClasificacion.CONFIDENCIAL &&
      documento.cite
    ) {
      //SOLO LO PUEDEN VISUALIZAR LAS PERSONAS QUE PARTICIPARON DEL FLUJO DEL DOCUMENTO
      const participaEnFlujoDocumento = documento.revisionDoc?.revisiones?.find(
        (revision) => {
          return (
            revision.participanteDoc.idUsuario === usuarioAuditoria &&
            (revision.estado === EstadoRevision.PENDIENTE ||
              revision.estado === EstadoRevision.APROBADO)
          )
        }
      )
      if (participaEnFlujoDocumento) {
        return true
      }
    }

    if (
      documento.resumen?.clasificacion === ParamClasificacion.RESERVADO &&
      documento.cite
    ) {
      // PERSONAS QUE PERTENEZCAN A LA MISMA UNIDAD
      if (
        participanteAuditoriaElegido &&
        participanteAuditoriaElegido.participanteSeleccionado.organismo ===
          documento.idOrganismo
      ) {
        return true
      }
    }

    // SI EL DOCUMENTO NO TIENE CLASIFICACIÓN, VERIFICAMOS SI PARTICIPO EN EL FLUJO DEL DOCUMENTO
    if (!documento.resumen?.clasificacion) {
      const participaEnFlujoDocumento = documento.revisionDoc?.revisiones?.find(
        (revision) => {
          return (
            revision.participanteDoc.idUsuario === usuarioAuditoria &&
            (revision.estado === EstadoRevision.PENDIENTE ||
              revision.estado === EstadoRevision.APROBADO)
          )
        }
      )
      if (participaEnFlujoDocumento) {
        return true
      }
    }

    return await Promise.resolve(false)
  }

  /**
   * SE DEBEN ASIGNAR PERMISOS EN BASE AL ORGANIGRAMA (UN JEFE DE UNIDAD PUEDE VER LOS DOCUMENTOS DE SUS DEPENDIENTES H.61)
   * @param documento
   * @param usuarioAuditoria
   * @param participante
   * @param realizarAccionComo
   * @returns
   */
  private async _verificaOrganigrama(
    documento: Documento,
    usuarioAuditoria: string,
    participante: ParticipanteAuditoria,
    realizarAccionComo?: RealizarAccionComo
  ) {
    this.logger.debug('_verificaOrganigrama...')

    // SOLO APLICA A DOCUMENTOS CON CLASIFICACIÓN RESERVADO
    if (!(documento.resumen?.clasificacion === ParamClasificacion.RESERVADO)) {
      return false
    }

    const participanteAuditoriaElegido =
      this.obtenerParticipanteAuditoriaSinError(
        'para ver el documento',
        participante,
        realizarAccionComo
      )

    // INI - movido desde PermisosDocumentoService.verificarPermisosDocumento
    const organismosPermitidos: string[] = []
    if (
      participanteAuditoriaElegido &&
      participanteAuditoriaElegido.participanteSeleccionado.tipo ===
        ParamTipoParticipanteHR.CARGO
    ) {
      const { organismosPermiso } =
        await this.obtenerOrganismosVisualizacionDocumentos(
          usuarioAuditoria,
          participanteAuditoriaElegido.participanteSeleccionado.idTipo
        )
      organismosPermitidos.push(...organismosPermiso)
    }

    if (
      organismosPermitidos.includes(documento.idOrganismo || '0') ||
      (participanteAuditoriaElegido &&
        participanteAuditoriaElegido.participanteSeleccionado.organismo ===
          documento.idOrganismo)
    ) {
      return true
    }

    return organismosPermitidos.length >= 1 && !documento.idOrganismo
    // FIN - movido
  }

  async obtenerOrganismosVisualizacionDocumentos(
    idUsuario: string,
    idCargo: string
  ) {
    // ORGANISMOS DE LOS QUE PUEDE VER LOS DOCUMENTOS DE MANERA JERÁRQUICA
    let organismosPermiso: string[] = []

    const organismosDeCargosQueTienenDependientes: string[] = []

    const cargoSeleccionado = await this.usuarioCargoServicio.buscarAsignacion(
      idUsuario,
      idCargo
    )

    if (!cargoSeleccionado) return { organismosPermiso }

    if (
      (cargoSeleccionado?.cargo.tipo === ParamTipoCargo.MAE ||
        cargoSeleccionado?.cargo.tipo === ParamTipoCargo.SUPERVISOR) &&
      cargoSeleccionado.estado === UsuarioCargoEstado.ACTIVO
    ) {
      organismosDeCargosQueTienenDependientes.push(
        cargoSeleccionado.cargo.idOrganismo
      )
    }

    for (const organismo of organismosDeCargosQueTienenDependientes) {
      if (organismosPermiso.includes(organismo)) {
        continue
      }

      const organismosDependientes =
        await this.organismoServicio.listarDependencias(organismo)

      organismosPermiso.push(organismo)
      organismosPermiso.push(
        ...organismosDependientes.map((organismo) => organismo.id)
      )
    }
    organismosPermiso = [...new Set(organismosPermiso)]

    return {
      organismosPermiso,
    }
  }

  /**
   * VERIFICAMOS SI EL USUARIO PARTICIPÓ DE LA HOJA DE RUTA DEL DOCUMENTO
   * @param documento
   * @param usuarioAuditoria
   * @param participante
   * @param realizarAccionComo
   * @returns
   */
  private async _verificaParticipacionHojaRuta(
    documento: Documento,
    usuarioAuditoria: string,
    participante: ParticipanteAuditoria,
    realizarAccionComo?: RealizarAccionComo
  ) {
    this.logger.debug('_verificaParticipacionHojaRuta...')

    // Si el documento es SECRETO no debe tener acceso por más que haya participado en el flujo de aprobación
    if (documento.resumen?.clasificacion === ParamClasificacion.SECRETO) {
      return false
    }

    const participanteAuditoriaElegido =
      this.obtenerParticipanteAuditoriaSinError(
        'para ver el documento',
        participante,
        realizarAccionComo
      )

    const idsCargos = await this.usuarioCargoServicio.obtenerTodosCargosUsuario(
      usuarioAuditoria,
      participante.tipo,
      realizarAccionComo
    )

    // movido desde PermisosDocumentoService.verificarPermisosDocumento
    const hojaRutaParticipante =
      await this.hojaRutaServicio.buscarParticipanteHojaRutaActivo(
        documento.hojaRutaDoc?.idHojaRuta,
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

    if (hojaRutaParticipante) {
      return true
    }

    // SI EN UNA DERIVACIÓN EL DOCUMENTO FUE MARCADO COMO PRINCIPAL LO PUEDO VISUALIZAR

    if (
      !participanteAuditoriaElegido ||
      !participanteAuditoriaElegido.participanteSeleccionado
    )
      return false

    const documentoPrincipalDeDerivacion =
      await this.derivacionServicio.obtenerDerivacionParaDocumentoPrincipal(
        documento.id,
        participanteAuditoriaElegido.participanteSeleccionado.idTipo,
        participante.tipo,
        idsCargos,
        usuarioAuditoria
      )

    return documentoPrincipalDeDerivacion?.idDocumentoPrincipal === documento.id
  }

  /**
   * SI EL DOCUMENTO ESTA SOLO EN BORRADOR, SOLO EL PROPIETARIO LO PUEDE VER
   * @param documento
   * @param usuarioAuditoria
   * @param participante
   * @returns
   */
  private async _verificaBorrador(
    documento: Documento,
    usuarioAuditoria: string,
    participante: ParticipanteAuditoria
  ) {
    this.logger.debug('_verificaBorrador...')

    // SI EL DOCUMENTO ESTA EN BORRADOR SOLO SU PROPIETARIO TIENE ACCESO A EL
    if (
      (documento.estado === EstadoDocumento.BORRADOR ||
        documento.estado === EstadoDocumento.OBSERVADO ||
        documento.estado === EstadoDocumento.ASOCIACION_RECHAZADA) &&
      documento.idUsuarioPropietario === usuarioAuditoria
    ) {
      return true
    }

    // SI EL DOCUMENTO ES EXTERNO FISICO Y ESTA EN BORRADOR CUALQUIER USUARIO DE TIPO VENTANILLA TIENE ACCESO AL EL
    if (
      documento.estado === EstadoDocumento.BORRADOR &&
      documento.hojaRutaDoc.hojaRuta.origen === OrigenHojaRuta.EXTERNO_FISICO &&
      participante.tipo === ParamTipoParticipanteHR.VENTANILLA
    ) {
      return true
    }

    return await Promise.resolve(false)
  }

  /**
   * SI FORMO PARTE DE LA REVISIÓN EN ESTADO PENDIENTE PODRE VER EL DOCUMENTO, REFERENCIAS Y PARTICIPANTES
   * @param documento
   * @param usuarioAuditoria
   * @returns
   */
  private async _verificaRevision(
    documento: Documento,
    usuarioAuditoria: string
  ) {
    this.logger.debug('_verificaRevision...')
    if (
      documento.estado === EstadoDocumento.EN_REVISION ||
      documento.estado === EstadoDocumento.REVISADO ||
      documento.estado === EstadoDocumento.PENDIENTE_ASOCIACION
    ) {
      const revisiones = documento.revisionDoc?.revisiones?.find((revision) => {
        return (
          revision.participanteDoc.idUsuario === usuarioAuditoria &&
          (revision.estado === EstadoRevision.PENDIENTE ||
            revision.estado === EstadoRevision.APROBADO)
        )
      })

      if (revisiones) {
        return true
      }
    }

    return await Promise.resolve(false)
  }

  private async _verificaPropietario(
    documento: Documento,
    usuarioAuditoria: string
  ) {
    this.logger.debug('_verificaPropietario...')
    if (documento.idUsuarioPropietario === usuarioAuditoria) {
      return true
    }

    return await Promise.resolve(false)
  }
}
