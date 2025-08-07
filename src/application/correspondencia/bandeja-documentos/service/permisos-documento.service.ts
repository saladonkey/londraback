import { Injectable, PreconditionFailedException } from '@nestjs/common'
import { BaseService } from '../../../../common/base'
import { Documento } from '../../documentos/entity'
import {
  ParamClasificacion,
  ParamTipoParticipacionDoc,
  ParamTipoParticipanteHR,
} from '../../../../common/constants/parametro.enum'
import { PermisosDocumentosDto } from '../dto/permisos-documentos.dto'
import { Messages } from '../../../../common/constants/response-messages'
import { EstadoRevision } from '../../revisiones-doc/contant'
import { EstadoDocumento } from '../../documentos/constant'
import {
  AccionesParaTablaEnum,
  PermisosDocumentoTablaEnum,
  PermisosEditorDocumento,
  PermisosVisorDocumento,
} from '../types'
import {
  EstadoHojaRuta,
  EstadoHojaRutaDocumento,
  ESTADOS_HOJAS_RUTA_PENDIENTES,
} from '../../hojas-ruta/constant'
import { RevisionDocService } from '../../revisiones-doc/service'
import { EstadosDocumentosEditar, TodasParticipacionesType } from '../constant'
import { EtiquetaComponente } from '../../../componentes'
import { IdRolEnum } from '../../../../core/authorization/rol.enum'
import { SolicitudesExternasSalidaEstado } from '../../documentos/entity/solicitudes-externas-salida.entity'
import { SolicitudesExternasSalidaRepository } from '../../documentos/repository/solicitudes-externas-salida.repository'
import { ValorListaContactoType } from '../../../componentes/lista-contactos/types'
import { verificaSiPuedoCompartirDocumento } from '../../../compartidos/utilitarios'

@Injectable()
export class PermisosDocumentoService extends BaseService {
  constructor(
    private revisionDocServicio: RevisionDocService,
    private readonly solicitudSalienteRepositorio: SolicitudesExternasSalidaRepository
  ) {
    super()
  }

  async obtenerAccionesDocumento(
    documento: Partial<Documento>,
    todasParticipaciones: TodasParticipacionesType | null,
    usuarioAuditoria: string,
    rolAuditoria: string | null,
    paraTabla: AccionesParaTablaEnum | null,
    participanteHojaRuta?: {
      hojaRutaEstaConmigo: boolean
      participeEnHojaRuta: boolean
      meCompartieron?: boolean
    },
    tipoAccion: 'visor' | 'editor' | 'tabla' = 'visor'
  ): Promise<PermisosDocumentosDto> {
    const permisos: PermisosDocumentosDto = {
      tabla: [],
      visor: [],
      editor: [],
    }

    if (!documento || !documento.id) {
      throw new PreconditionFailedException(Messages.DOCUMENTO_NOT_FOUND)
    }

    if (!todasParticipaciones) {
      if (participanteHojaRuta?.meCompartieron) {
        permisos.tabla.push(PermisosDocumentoTablaEnum.VER)
      }
      return permisos
    }

    const esPropietario = documento.idUsuarioPropietario === usuarioAuditoria
    const esDocumentoSecreto =
      documento.resumen?.clasificacion === ParamClasificacion.SECRETO &&
      (documento.cite || documento.idCite)
    const esVentanilla =
      todasParticipaciones.tipo === ParamTipoParticipanteHR.VENTANILLA
    const esBorradorUObservado = EstadosDocumentosEditar.includes(
      documento.estado as EstadoDocumento
    )
    const esBorradorObservadoRechazado = [
      EstadoDocumento.BORRADOR,
      EstadoDocumento.OBSERVADO,
      EstadoDocumento.ASOCIACION_RECHAZADA,
    ].includes(documento.estado as EstadoDocumento)

    // Acciones comunes para visor y tabla
    const accionesComunes = {
      duplicar:
        esPropietario &&
        !esDocumentoSecreto &&
        todasParticipaciones.tipo === ParamTipoParticipanteHR.CARGO,
      enviarDocumentoExterno:
        EstadoDocumento.FIRMADO &&
        rolAuditoria === IdRolEnum.GESTOR_SALIDA &&
        todasParticipaciones.tipo ===
          ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA,
      revisionesPendientes:
        documento.revisionDoc?.cicloActual &&
        [
          EstadoDocumento.EN_REVISION,
          EstadoDocumento.PENDIENTE_ASOCIACION,
        ].includes(documento.estado as EstadoDocumento),
      borradorObservadoRechazado:
        esBorradorObservadoRechazado && esPropietario && !esVentanilla,
    }

    // Lógica común para acciones
    if (accionesComunes.duplicar) {
      if (esBorradorUObservado) {
        permisos.editor.push(PermisosEditorDocumento.DUPLICAR)
      } else {
        permisos.visor.push(PermisosVisorDocumento.DUPLICAR)
      }
    }

    if (
      accionesComunes.enviarDocumentoExterno &&
      ESTADOS_HOJAS_RUTA_PENDIENTES.includes(
        documento.hojaRutaDoc?.hojaRuta?.estado as EstadoHojaRuta
      )
    ) {
      const compDestinatarios = documento.datos?.find(
        (item) => item.clave.split('_')[0] === EtiquetaComponente.listaContactos
      )

      if (compDestinatarios) {
        const valorComponente = compDestinatarios?.valor
          .valor as ValorListaContactoType

        if (valorComponente.items.find((item) => item.idEntidadGobBo)) {
          const solicitudEnviadaAnteriormente =
            await this.solicitudSalienteRepositorio.buscarPorDocumento(
              documento.id
            )

          if (
            solicitudEnviadaAnteriormente?.estadoSolicitud ===
              SolicitudesExternasSalidaEstado.ENVIADO ||
            solicitudEnviadaAnteriormente?.estadoSolicitud ===
              SolicitudesExternasSalidaEstado.PENDIENTE ||
            solicitudEnviadaAnteriormente?.estadoSolicitud ===
              SolicitudesExternasSalidaEstado.RECHAZADO
          ) {
            if (
              solicitudEnviadaAnteriormente?.estadoSolicitud ===
              SolicitudesExternasSalidaEstado.PENDIENTE
            ) {
              permisos.visor.push(
                PermisosVisorDocumento.ENVIAR_DOCUMENTO_EXTERNO
              )
            } else {
              permisos.visor.push(
                PermisosVisorDocumento.REENVIAR_DOCUMENTO_EXTERNO
              )
            }
          }
        }
      }
    }

    if (
      accionesComunes.revisionesPendientes &&
      documento.revisionDoc &&
      todasParticipaciones.tieneParticipacionActiva
    ) {
      const revisiones =
        await this.revisionDocServicio.listarRevisionesPorDocumento(
          documento.id,
          documento.revisionDoc.cicloActual
        )

      const revisionesPendientesUsuarioAuditoria =
        todasParticipaciones.tipo === ParamTipoParticipanteHR.CARGO
          ? revisiones.filter(
              (rev) =>
                rev.estado === EstadoRevision.PENDIENTE &&
                rev.participanteDoc.idUsuario === usuarioAuditoria &&
                rev.participanteDoc.idCargo &&
                todasParticipaciones.idTipoList.includes(
                  rev.participanteDoc.idCargo
                )
            )
          : []

      if (revisionesPendientesUsuarioAuditoria.length > 0) {
        const participanteParaAsociacion = revisiones.find(
          (rev) =>
            rev.participanteDoc.tipoParticipacion ===
            ParamTipoParticipacionDoc.PARA_ASOCIACION
        )

        if (
          documento.hojaRutaDoc?.estado === EstadoHojaRutaDocumento.PENDIENTE &&
          participanteParaAsociacion
        ) {
          permisos.visor.push(
            PermisosVisorDocumento.ACEPTAR_ASOCIACION,
            PermisosVisorDocumento.RECHAZAR_ASOCIACION
          )
        } else {
          permisos.visor.push(
            PermisosVisorDocumento.APROBAR,
            PermisosVisorDocumento.OBSERVAR
          )
        }
      }
    }

    if (accionesComunes.borradorObservadoRechazado) {
      switch (documento.estado) {
        case EstadoDocumento.BORRADOR:
        case EstadoDocumento.OBSERVADO:
          permisos.editor.push(
            PermisosEditorDocumento.ENVIAR,
            PermisosEditorDocumento.GUARDAR
          )
          break
        case EstadoDocumento.ASOCIACION_RECHAZADA:
          permisos.visor.push(
            PermisosVisorDocumento.ASOCIAR_NUEVA_HOJA_RUTA,
            PermisosVisorDocumento.ASOCIAR_OTRA_HOJA_RUTA,
            PermisosVisorDocumento.VOLVER_A_ENVIAR
          )
          break
      }
    }

    // Lógica específica para la tabla
    if (tipoAccion === 'tabla') {
      const permisosTabla = new Set<PermisosDocumentoTablaEnum>()

      if (
        paraTabla === AccionesParaTablaEnum.MIS_DOCUMENTOS &&
        todasParticipaciones.tieneParticipacionActiva
      ) {
        // COMPARTIR
        const { puedoCompartirlo } = verificaSiPuedoCompartirDocumento(
          documento,
          usuarioAuditoria,
          todasParticipaciones.participacionActivaEsMAE
        )
        if (puedoCompartirlo) {
          permisosTabla.add(PermisosDocumentoTablaEnum.COMPARTIR)
        }
      }

      if (documento.revisionDoc?.cicloActual) {
        const revisionesPendientesUsuarioAuditoria =
          this.obtenerRevisionesPendientesUsuarioAuditoria(
            documento,
            usuarioAuditoria,
            todasParticipaciones
          )

        if (revisionesPendientesUsuarioAuditoria?.length > 0) {
          permisosTabla.add(PermisosDocumentoTablaEnum.VER)
          permisosTabla.add(PermisosDocumentoTablaEnum.SEGUIMIENTO)
        }

        if (
          this.formoParteFlujoAprobacion(
            documento,
            usuarioAuditoria,
            todasParticipaciones
          )
        ) {
          permisosTabla.add(PermisosDocumentoTablaEnum.VER)
          permisosTabla.add(PermisosDocumentoTablaEnum.SEGUIMIENTO)
        }
      }

      const puedeEditarEliminar =
        esBorradorUObservado && esPropietario && !esVentanilla

      const puedeVerSeguir =
        (participanteHojaRuta?.hojaRutaEstaConmigo ||
          participanteHojaRuta?.participeEnHojaRuta ||
          participanteHojaRuta?.meCompartieron ||
          (esPropietario && !esDocumentoSecreto)) &&
        documento.estado !== EstadoDocumento.BORRADOR

      if (puedeEditarEliminar) {
        permisosTabla.add(PermisosDocumentoTablaEnum.EDITAR)
        permisosTabla.add(PermisosDocumentoTablaEnum.ELIMINAR)
      }

      if (
        documento.estado === EstadoDocumento.ASOCIACION_RECHAZADA &&
        esPropietario
      ) {
        permisosTabla.add(PermisosDocumentoTablaEnum.VER)
        permisosTabla.add(PermisosDocumentoTablaEnum.SEGUIMIENTO)
        permisosTabla.add(PermisosDocumentoTablaEnum.ELIMINAR)
      }

      if (
        esVentanilla &&
        documento.estado === EstadoDocumento.BORRADOR &&
        esPropietario
      ) {
        permisosTabla.add(PermisosDocumentoTablaEnum.EDITAR_SOLICITUD)
      }

      if (puedeVerSeguir) {
        permisosTabla.add(PermisosDocumentoTablaEnum.VER)
        permisosTabla.add(PermisosDocumentoTablaEnum.SEGUIMIENTO)
      }

      if (esBorradorUObservado) {
        permisosTabla.delete(PermisosDocumentoTablaEnum.VER)
      }

      if (
        AccionesParaTablaEnum.REPOSITORIO === paraTabla ||
        AccionesParaTablaEnum.ACCESOS === paraTabla ||
        (AccionesParaTablaEnum.MIS_DOCUMENTOS === paraTabla &&
          !esDocumentoSecreto)
      ) {
        permisosTabla.add(PermisosDocumentoTablaEnum.VER)
        permisosTabla.add(PermisosDocumentoTablaEnum.SEGUIMIENTO)
      }

      const soyMAE = Boolean(todasParticipaciones.participacionActivaEsMAE)
      if (
        (documento.cite || documento.idCite) &&
        esDocumentoSecreto &&
        !soyMAE
      ) {
        permisosTabla.clear()
      }

      // SI LA TABLA ES PENDIENTES APROBACIÓN SOLO DEVOLVEMOS EL SEGUIMIENTO
      if (
        paraTabla === AccionesParaTablaEnum.PENDIENTES_DE_APROBACION ||
        paraTabla === AccionesParaTablaEnum.PENDIENTES_DE_FIRMA
      ) {
        const agregarSeguimiento =
          !esDocumentoSecreto ||
          permisosTabla.has(PermisosDocumentoTablaEnum.VER)
        permisosTabla.clear()
        if (agregarSeguimiento) {
          permisosTabla.add(PermisosDocumentoTablaEnum.SEGUIMIENTO)
        }
        // APROBAR CON CD
        if (paraTabla === AccionesParaTablaEnum.PENDIENTES_DE_APROBACION) {
          permisosTabla.add(PermisosDocumentoTablaEnum.APROBAR_CON_CIUDADANIA)
        }

        // FIRMAR
        if (paraTabla === AccionesParaTablaEnum.PENDIENTES_DE_FIRMA) {
          permisosTabla.add(PermisosDocumentoTablaEnum.FIRMAR_DIGITALMENTE)
        }
      }

      permisos.tabla = Array.from(permisosTabla)
      const ordenAcciones = [
        PermisosDocumentoTablaEnum.EDITAR,
        PermisosDocumentoTablaEnum.VER,
        PermisosDocumentoTablaEnum.SEGUIMIENTO,
        PermisosDocumentoTablaEnum.ELIMINAR,
      ]

      permisos.tabla.sort((a, b) => {
        return ordenAcciones.indexOf(a) - ordenAcciones.indexOf(b)
      })
    }

    return permisos
  }

  private obtenerRevisionesPendientesUsuarioAuditoria(
    documento: Partial<Documento>,
    usuarioAuditoria: string,
    participanteSeleccionado: TodasParticipacionesType
  ) {
    return [
      EstadoDocumento.EN_REVISION,
      EstadoDocumento.PENDIENTE_ASOCIACION,
    ].includes(documento.estado as EstadoDocumento)
      ? documento.revisionDoc?.revisiones.filter(
          (rev) =>
            rev.estado === EstadoRevision.PENDIENTE &&
            rev.participanteDoc.idUsuario === usuarioAuditoria &&
            participanteSeleccionado.tipo === ParamTipoParticipanteHR.CARGO &&
            participanteSeleccionado.idTipoList.includes(
              rev.participanteDoc.idCargo || ''
            )
        ) || []
      : []
  }

  private formoParteFlujoAprobacion(
    documento: Partial<Documento>,
    usuarioAuditoria: string,
    participanteSeleccionado: TodasParticipacionesType
  ) {
    return documento.revisionDoc?.revisiones?.some(
      (rev) =>
        rev.participanteDoc?.idUsuario === usuarioAuditoria &&
        participanteSeleccionado.tipo === ParamTipoParticipanteHR.CARGO &&
        participanteSeleccionado.idTipoList.includes(
          rev.participanteDoc.idCargo || ''
        ) &&
        (rev.estado === EstadoRevision.APROBADO ||
          rev.estado === EstadoRevision.OBSERVADO)
    )
  }
}
