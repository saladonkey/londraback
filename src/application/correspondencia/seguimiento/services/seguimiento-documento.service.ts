import { Injectable } from '@nestjs/common'
import { BaseService } from '../../../../common/base'
import { RevisionDocService } from '../../revisiones-doc/service'
import { AprobacionFirmaService } from '../../aprobaciones-firmas/service'
import { VerificaAccesoDocumentoService } from '../../bandeja-documentos/service'
import { TipoParticipanteDto } from '../../bandeja-documentos/dto'
import { ParticipanteAuditoria } from '../../../../common/dto/abstract-controller.dto'
import {
  DetalleSeguimientoDocumentoDto,
  ItemDatosSeguimientoDocExterno,
  ParticipantesDocSeguimiento,
  SeguimientoDocumentoDto,
} from '../dto/seguimiento-documento.dto'
import { ParamTipoParticipacionDoc } from '../../../../common/constants/parametro.enum'
import { UtilService } from '../../../../common/lib/util.service'
import {
  AccionesSeguimientoDocumento,
  ColoresSeguimientoDocumento,
  IconosSeguimientoDocumento,
} from '../types'
import { EstadoRevision } from '../../revisiones-doc/contant'
import { EstadoFirmaAprobDocumento } from '../../aprobaciones-firmas/constant'
import {
  DatosRespuestaSolicitudExternaSalidaJSON,
  EstadoDocumento,
} from '../../documentos/constant'
import { MENSAJE_DOCUMENTO_SIN_CITE } from '../../../../common/constants'
import { SolicitudesExternasSalidaEstado } from '../../documentos/entity/solicitudes-externas-salida.entity'
import { DatosEnvioSolicitudExternaSalidaJSON } from '../../bandeja-documentos/service/flujo-documento-externo.service'

@Injectable()
export class SeguimientoDocumentoService extends BaseService {
  constructor(
    private revisionDocServicio: RevisionDocService,
    private aprobacionFirmaServicio: AprobacionFirmaService,
    private verificaAccesoDocumentoServicio: VerificaAccesoDocumentoService
  ) {
    super()
  }

  async obtenerSeguimientoDocumento(
    idDocumento: string,
    filtro: TipoParticipanteDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string
  ) {
    const documento =
      await this.verificaAccesoDocumentoServicio.verificaAccesoPorIdDocumento(
        idDocumento,
        {
          mensajeError: 'No tiene permisos suficientes para ver el seguimiento',
        },
        usuarioAuditoria,
        participante,
        filtro.realizarAccionComo
      )

    const revisiones =
      await this.revisionDocServicio.obtenerRevisionesDocumento(
        idDocumento,
        undefined
      )

    const seguimiento: SeguimientoDocumentoDto[] = []

    const participantePropietario = revisiones.find(
      (rev) =>
        rev.participanteDoc.tipoParticipacion ===
        ParamTipoParticipacionDoc.PROPIETARIO
    )

    for (const [index, revision] of revisiones.entries()) {
      const esPropietario =
        revision.participanteDoc.tipoParticipacion ===
        ParamTipoParticipacionDoc.PROPIETARIO

      const esParticipanteDE =
        revision.participanteDoc.tipoParticipacion ===
        ParamTipoParticipacionDoc.DE

      const nombreCompleto = UtilService.armarNombreCompleto(
        revision.participanteDoc.usuario.persona
      )

      const nombreCargo = revision.participanteDoc.cargo
        ? UtilService.armarNombreCargoAsignado({
            tituloCargo: revision.participanteDoc.cargo.nombre,
            esInterino: revision.participanteDoc.participanteInterino,
          })
        : undefined

      const resultado: SeguimientoDocumentoDto = {
        accion: AccionesSeguimientoDocumento.CREO,
        fechaAccion: UtilService.formatoFecha(revision.fechaAsignacion),
        nombres: nombreCompleto,
        genero: revision.participanteDoc.usuario?.persona.genero ?? undefined,
        urlFotoPerfil: revision.participanteDoc.usuario.persona.fotoPerfil
          ? UtilService.armarURLSegura(
              String(process.env.URL_BACKEND),
              `storage/foto-perfil`,
              revision.participanteDoc.usuario.persona.fotoPerfil
            )
          : undefined,
        cargo: nombreCargo,
        tipoParticipacion:
          revision.participanteDoc.paramTipoParticipacionDoc?.nombre,
        props: index % 2 === 0 ? { position: 'right' } : { position: 'left' },
        observaciones: undefined,
        estado: revision.estado as EstadoRevision,
      }

      if (esPropietario) {
        if (
          (revision.estado === EstadoRevision.PENDIENTE &&
            revision.nroCiclo === 1) ||
          (revision.estado === EstadoRevision.APROBADO &&
            revision.nroCiclo === 1)
        ) {
          const existeCreo = seguimiento.find(
            (item) => item.accion === AccionesSeguimientoDocumento.CREO
          )
          if (existeCreo) {
            resultado.accion = AccionesSeguimientoDocumento.ENVIO
            resultado.fechaAccion = UtilService.formatoFecha(
              String(revision.fechaAsignacion)
            )
          }
          seguimiento.push(resultado)
          continue
        }

        if (
          revision.estado === EstadoRevision.PENDIENTE &&
          revision.nroCiclo > 1
        ) {
          resultado.accion = AccionesSeguimientoDocumento.RECIBIO
          resultado.fechaAccion = UtilService.formatoFecha(
            String(revision.fechaAsignacion)
          )
          seguimiento.push(resultado)
          continue
        }

        if (
          revision.estado === EstadoRevision.APROBADO &&
          revision.nroCiclo > 1
        ) {
          const existeCreo = seguimiento.find(
            (item) => item.accion === AccionesSeguimientoDocumento.CREO
          )
          if (existeCreo) {
            resultado.accion = AccionesSeguimientoDocumento.EDITO
            resultado.fechaAccion = UtilService.formatoFecha(
              String(revision.fechaAsignacion)
            )
            seguimiento.push(resultado)
            continue
          } else {
            resultado.accion = AccionesSeguimientoDocumento.ENVIO
            resultado.fechaAccion = UtilService.formatoFecha(
              String(revision.fechaRevision)
            )
            seguimiento.push(resultado)
            continue
          }
        }
      }

      if (!esPropietario) {
        if (revision.estado === EstadoRevision.PENDIENTE) {
          resultado.accion = AccionesSeguimientoDocumento.RECIBIO
          resultado.fechaAccion = UtilService.formatoFecha(
            revision.fechaAsignacion
          )
          seguimiento.push(resultado)
          continue
        }

        if (revision.estado === EstadoRevision.APROBADO) {
          if (esParticipanteDE) {
            const participanteDePropietario =
              participantePropietario?.participanteDoc.idUsuario ===
                revision.participanteDoc.idUsuario &&
              participantePropietario?.participanteDoc.idCargo ===
                revision.participanteDoc.idCargo

            if (participanteDePropietario) {
              resultado.accion = AccionesSeguimientoDocumento.ENVIO
              resultado.fechaAccion = UtilService.formatoFecha(
                String(revision.fechaRevision)
              )
              seguimiento.push(resultado)
              continue
            } else {
              resultado.accion = AccionesSeguimientoDocumento.APROBO
              resultado.fechaAccion = UtilService.formatoFecha(
                String(revision.fechaRevision)
              )
              seguimiento.push(resultado)
              continue
            }
          } else if (
            revision.participanteDoc.tipoParticipacion ===
            ParamTipoParticipacionDoc.PARA_ASOCIACION
          ) {
            resultado.accion = AccionesSeguimientoDocumento.ACEPTO_ASOCIACION
            resultado.fechaAccion = UtilService.formatoFecha(
              String(revision.fechaRevision)
            )
            seguimiento.push(resultado)
            continue
          } else {
            resultado.accion = AccionesSeguimientoDocumento.REVISO
            resultado.fechaAccion = UtilService.formatoFecha(
              String(revision.fechaRevision)
            )
            seguimiento.push(resultado)
            continue
          }
        }

        if (revision.estado === EstadoRevision.OBSERVADO) {
          resultado.accion = AccionesSeguimientoDocumento.OBSERVO
          resultado.fechaAccion = UtilService.formatoFecha(
            String(revision.fechaRevision)
          )
          resultado.observaciones = revision.observacion
            ? (revision.observacion['general'] as string)
            : undefined

          seguimiento.push(resultado)
          continue
        }
      }

      seguimiento.push(resultado)
    }
    seguimiento.forEach((item) => {
      switch (item.accion) {
        case AccionesSeguimientoDocumento.CREO:
          item.icono = IconosSeguimientoDocumento.CREO
          item.color = ColoresSeguimientoDocumento.CREO
          break
        case AccionesSeguimientoDocumento.ENVIO:
          item.icono = IconosSeguimientoDocumento.ENVIO
          item.color = ColoresSeguimientoDocumento.ENVIO

          break
        case AccionesSeguimientoDocumento.REVISO:
          item.icono = IconosSeguimientoDocumento.REVISO
          item.color = ColoresSeguimientoDocumento.REVISO
          break
        case AccionesSeguimientoDocumento.APROBO:
          item.icono = IconosSeguimientoDocumento.APROBO
          item.color = ColoresSeguimientoDocumento.APROBO
          break
        case AccionesSeguimientoDocumento.RECIBIO:
          item.icono = IconosSeguimientoDocumento.RECIBIO
          item.color = ColoresSeguimientoDocumento.RECIBIO
          break
        case AccionesSeguimientoDocumento.OBSERVO:
          item.icono = IconosSeguimientoDocumento.OBSERVO
          item.color = ColoresSeguimientoDocumento.OBSERVO
          break
        case AccionesSeguimientoDocumento.EDITO:
          item.icono = IconosSeguimientoDocumento.EDITO
          item.color = ColoresSeguimientoDocumento.EDITO
          break
        case AccionesSeguimientoDocumento.ACEPTO_ASOCIACION:
          item.icono = IconosSeguimientoDocumento.ACEPTO_ASOCIACION
          item.color = ColoresSeguimientoDocumento.ACEPTO_ASOCIACION
          break
      }
    })

    // AGREGAMOS AL SEGUIMIENTO LA ENTIDAD SI EL DOCUMENTO FUE ENVIADO EXTERNAMENTE
    const seguimientoDocumentoExterno: ItemDatosSeguimientoDocExterno[] = []
    if (
      (documento.solicitudSaliente &&
        documento.solicitudSaliente.datos &&
        documento.solicitudSaliente.datos.length > 0) ||
      (documento.solicitudSaliente &&
        documento.solicitudSaliente.respuesta &&
        documento.solicitudSaliente.respuesta.length > 0)
    ) {
      const seguimientodocExterno = this.armarDatosSeguimientoDocumentoExterno(
        documento,
        documento.solicitudSaliente.datos || [],
        documento.solicitudSaliente.respuesta || []
      )
      seguimientoDocumentoExterno.push(...seguimientodocExterno)
    }

    const participantesFirma =
      await this.listarParticipanteAprobDocumento(idDocumento)

    const informacionDocumento: DetalleSeguimientoDocumentoDto = {
      documento: {
        id: documento.id,
        cite: documento.cite?.cite || MENSAJE_DOCUMENTO_SIN_CITE,
        asunto: (documento.resumen['asunto'] as string) || '',
        estado: documento.estado as EstadoDocumento,
        validezLegal: documento.plantillaDoc?.datosPlantilla?.validezLegal,
      },
      participantes: participantesFirma,
      seguimiento,
      tieneSeguimientoExterno: seguimientoDocumentoExterno.length > 0,
      datosSeguimientoExterno:
        seguimientoDocumentoExterno.length > 0
          ? seguimientoDocumentoExterno
          : undefined,
    }

    return informacionDocumento
  }

  private async listarParticipanteAprobDocumento(idDocumento: string) {
    const aprobacionesDoc =
      await this.aprobacionFirmaServicio.buscarFirmasPorIdDocumento(idDocumento)

    const formatoParticipante: ParticipantesDocSeguimiento[] =
      aprobacionesDoc.map((aprobacion) => {
        return {
          id: aprobacion.id,
          nombre: UtilService.armarNombreCompleto(
            aprobacion.participanteDoc.usuario.persona
          ),
          titulo: UtilService.armarNombreCargoAsignado({
            tituloCargo: aprobacion.participanteDoc?.cargo?.nombre,
            esInterino: aprobacion.participanteDoc?.participanteInterino,
          }),
          fechaFirmaAprobacion: aprobacion.fechaFirmaAprobacion
            ? UtilService.formatoFecha(aprobacion.fechaFirmaAprobacion)
            : undefined,
          estado: aprobacion.estado as EstadoFirmaAprobDocumento,
          genero:
            aprobacion.participanteDoc.usuario.persona.genero || undefined,
          srcFoto: aprobacion.participanteDoc.usuario.persona.fotoPerfil
            ? UtilService.armarURLSegura(
                String(process.env.URL_BACKEND),
                `storage/foto-perfil`,
                aprobacion.participanteDoc.usuario.persona.fotoPerfil
              )
            : undefined,
        }
      })

    return formatoParticipante
  }

  private armarDatosSeguimientoDocumentoExterno(
    documento: {
      estado: string
      solicitudSaliente: {
        fechaCreacion: Date
        estadoSolicitud: string
      }
    },
    datosEnvio: DatosEnvioSolicitudExternaSalidaJSON[],
    datosRespuesta: DatosRespuestaSolicitudExternaSalidaJSON[]
  ) {
    // ORDENAMOS LOS DATOS DE ENVIÓ Y RESPUESTA POR FECHA
    const datosEnvioOrdenados = this.ordenarObjetosPorFecha(
      [...datosEnvio, ...datosRespuesta],
      'desc'
    )

    if (datosEnvioOrdenados.length === 0) return []

    const itemsSegimiento: ItemDatosSeguimientoDocExterno[] = []

    for (const [index, item] of datosEnvioOrdenados.entries()) {
      // IDENTIFICAMOS SI EL ITEM ES DATOS DE ENVIO O DATOS DE RESPUESTA
      if ('datosEnvio' in item) {
        const itemDatosEnvio = item as DatosEnvioSolicitudExternaSalidaJSON

        const tipoEnvio = (
          i: number,
          item: DatosEnvioSolicitudExternaSalidaJSON
        ) =>
          i === datosEnvioOrdenados.length - 1
            ? 'ENVÍO'
            : item.enviadoPor
              ? 'REENVÍO'
              : 'ENVÍO'

        const accionDocExterno = tipoEnvio(index, item)

        const newItemSalida: ItemDatosSeguimientoDocExterno = {
          iconoAccion: accionDocExterno,
          fecha: UtilService.formatoFecha(
            itemDatosEnvio.datosEnvio.fechaHoraEnvio ||
              documento.solicitudSaliente.fechaCreacion
          ),
          accion:
            accionDocExterno === 'REENVÍO' ? 'Reenviado por' : 'Enviado por',
          nombreEntidad:
            itemDatosEnvio.valorComponenteContacto.nombreEntidad || '',
          nombrePersona: UtilService.capitalizarPrimerasLetras(
            itemDatosEnvio.enviadoPor || ''
          ),
          mensaje: '',
        }
        itemsSegimiento.push(newItemSalida)
      } else if (item.respuesta) {
        const itemRespuesta = item as DatosRespuestaSolicitudExternaSalidaJSON
        const solicitudRechazada =
          itemRespuesta.estado === SolicitudesExternasSalidaEstado.RECHAZADO

        const newItemRespuesta: ItemDatosSeguimientoDocExterno = {
          iconoAccion: solicitudRechazada ? 'RECHAZO' : 'RECEPCION',
          fecha: itemRespuesta.respuesta.datos?.fechaRecepcion
            ? UtilService.formatoFecha(
                itemRespuesta.respuesta.datos.fechaRecepcion
              )
            : itemRespuesta.fecha
              ? UtilService.formatoFecha(itemRespuesta.fecha)
              : '',
          accion: solicitudRechazada
            ? AccionesSeguimientoDocumento.RECHAZO_ENTIDAD
            : AccionesSeguimientoDocumento.RECEPCION_ENTIDAD,
          nombreEntidad:
            datosEnvio[0].valorComponenteContacto.nombreEntidad || '',
          nombrePersona: 'Entidad externa',
          mensaje: solicitudRechazada
            ? itemRespuesta.respuesta.mensaje || ''
            : itemRespuesta.respuesta.datos?.hojaRuta
              ? `Hoja de ruta: ${itemRespuesta.respuesta.datos?.hojaRuta}`
              : '',
        }
        itemsSegimiento.push(newItemRespuesta)
      }
    }

    return itemsSegimiento
  }

  private ordenarObjetosPorFecha(
    arr: (
      | DatosEnvioSolicitudExternaSalidaJSON
      | DatosRespuestaSolicitudExternaSalidaJSON
    )[],
    orden: 'asc' | 'desc' = 'asc'
  ) {
    const arrayOrdenado = [...arr]
    arrayOrdenado.sort((a, b) => {
      const fechaA = new Date(a.fecha).getTime()
      const fechaB = new Date(b.fecha).getTime()
      return orden === 'asc' ? fechaA - fechaB : fechaB - fechaA
    })

    return arrayOrdenado
  }
}
