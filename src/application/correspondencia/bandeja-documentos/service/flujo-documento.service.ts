import { Injectable, PreconditionFailedException } from '@nestjs/common'
import { BaseService } from '../../../../common/base'
import { AprobacionFirmaService } from '../../aprobaciones-firmas/service'
import { EntityManager } from 'typeorm'
import {
  CrearParticipanteDocDto,
  DatosPlantillaDocumentoDto,
} from '../../documentos/dto'
import {
  ParamBandeja,
  ParamTipoAsignacionCargo,
  ParamTipoCargo,
  ParamTipoParticipacionDoc,
  ParamTipoParticipanteHR,
  ParamTipoPlantilla,
} from '../../../../common/constants/parametro.enum'
import { DatoJSON } from '../../../admin/plantillas/constant'
import { EtiquetaComponente } from '../../../componentes'
import {
  ComponentesDocumentoService,
  DocumentoService,
} from '../../documentos/service'
import { ValorArchivoAdjunto } from '../../../componentes/archivo-adjunto/types'
import {
  BandejaParticipantesDocumentoType,
  DocumentoFlujoAprobacionType,
  ParticipantePropietarioDocType,
  ParticipantesDocumentoType,
} from '../constant'
import {
  EstadoDocumento,
  TipoCreacionDocumento,
} from '../../documentos/constant'
import { RevisionDocService } from '../../revisiones-doc/service'
import { ListaParticipantesDto, ObservacionDocumentoDto } from '../dto'
import { Messages } from '../../../../common/constants/response-messages'
import {
  HojaRutaService,
  ParticipanteHojaRutaService,
} from '../../hojas-ruta/service'
import {
  EstadoHojaRuta,
  EstadoHojaRutaDocumento,
  EstadoParticipanteHojaRuta,
  RealizarAccionComo,
} from '../../hojas-ruta/constant'
import { OrigenCite } from '../../gestor-cites/constant'
import dayjs from 'dayjs'
import { ParticipanteAuditoria } from '../../../../common/dto/abstract-controller.dto'
import { GestorCiteService } from '../../gestor-cites/service'
import { ParticipanteDoc } from '../../documentos/entity'
import {
  DestinatarioDerivacionItem,
  ValorDerivacionAutomatica,
} from '../../../componentes/derivacion-automatica/types'
import { DerivacionesHojaRutaDto } from '../../derivaciones/dto'
import { DerivacionService } from '../../derivaciones/service'
import { EstadoRevision } from '../../revisiones-doc/contant'
import { UtilService } from '../../../../common/lib/util.service'
import { ConsultaUsuarioInternoService } from '../../../admin/usuarios-internos/service'
import {
  TareasCompletadasEnum,
  TareasHojaRutaEnum,
  TareasHojaRutaType,
} from '../../hojas-ruta/types'
import { FlujoAnulacionDocumentoService } from './flujo-anulacion-documento.service'
import { FlujoDocumentoMasivoService } from './flujo-documento-masivo.service'
import { ValorDocumentoMasivoType } from '../../../componentes/documento-masivo/types'
import { RespuestaCiudadanoService } from '../../../componentes/respuesta-ciudadano/respuesta-ciudadano.service'
import { UsuarioCargoEstado } from '../../../admin/cargos/constant'
import { ValorListaContactoType } from '../../../componentes/lista-contactos/types'
import { SolicitudesExternasSalidaRepository } from '../../documentos/repository/solicitudes-externas-salida.repository'
import { SolicitudesExternasSalidaEstado } from '../../documentos/entity/solicitudes-externas-salida.entity'
import { v4 as uuid } from 'uuid'

@Injectable()
export class FlujoDocumentoService extends BaseService {
  constructor(
    private aprobacionFirmaServicio: AprobacionFirmaService,
    private documentoServicio: DocumentoService,
    private revisionDocServicio: RevisionDocService,
    private hojaRutaServicio: HojaRutaService,
    private participanteHojaRutaServicio: ParticipanteHojaRutaService,
    private gestorCiteServicio: GestorCiteService,
    private componentesDocumentoService: ComponentesDocumentoService,
    private derivacionServicio: DerivacionService,
    private componentesDocumentoServicio: ComponentesDocumentoService,
    private consultaUsuarioInterno: ConsultaUsuarioInternoService,
    private flujoAnulacionDocumentoServicio: FlujoAnulacionDocumentoService,
    private flujoDocumentoInternoMasivoServicio: FlujoDocumentoMasivoService,
    private respuestaCiudadanoServicio: RespuestaCiudadanoService,
    private solicitudesSalientesRepositorio: SolicitudesExternasSalidaRepository
  ) {
    super()
  }

  // #region flujo de aprobaciones documento
  async enviarDocumentoParaRevision(
    idDocumento: string,
    realizarAccionComo: RealizarAccionComo | undefined,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const { idTipoParticipante } = this.obtenerParticipanteAuditoria(
      `para enviar el documento`,
      participante,
      realizarAccionComo
    )

    const documento =
      await this.documentoServicio.obtenerDocumentoParaGenerarPDF(
        idDocumento,
        transaction
      )

    if (!documento) {
      throw new PreconditionFailedException(Messages.DOCUMENTO_NOT_FOUND)
    }

    if (
      documento.estado !== EstadoDocumento.BORRADOR &&
      documento.estado !== EstadoDocumento.OBSERVADO &&
      documento.estado !== EstadoDocumento.ASOCIACION_RECHAZADA
    ) {
      throw new PreconditionFailedException(Messages.DOCUMENTO_ENVIADO_REVISION)
    }

    const plantillaDocumento = documento.plantillaDoc?.datosPlantilla

    const op = async (transaction: EntityManager) => {
      await this.consultaUsuarioInterno.verificarCargoActivoUsuario(
        usuarioAuditoria,
        idTipoParticipante,
        'enviar un documento',
        transaction
      )

      if (
        [
          EstadoHojaRuta.CERRADO,
          EstadoHojaRuta.ANULADO,
          EstadoHojaRuta.ELIMINADO,
        ].includes(documento.hojaRutaDoc.hojaRuta.estado as EstadoHojaRuta) ||
        !documento.hojaRutaDoc.hojaRuta
      ) {
        throw new PreconditionFailedException(
          'La hoja de ruta a la que pertenece el documento no contiene un estado valido o no existe'
        )
      }

      this.componentesDocumentoService.verificarParticipacionUsuarioAuditoriaFlujoAprobacion(
        plantillaDocumento,
        {
          valores: documento.datos.reduce((nuevoValor, dato) => {
            nuevoValor[dato.clave] = dato.valor.valor
            return nuevoValor
          }, {}),
        },
        idTipoParticipante,
        usuarioAuditoria
      )

      if (
        documento.hojaRutaDoc.estado === EstadoHojaRutaDocumento.RECHAZADO ||
        documento.hojaRutaDoc.estado === EstadoHojaRutaDocumento.PENDIENTE
      ) {
        // VERIFICAMOS EL PARTICIPANTE DEL DOCUMENTO SI ES PARA ASOCIACIÓN
        await this.participanteAsociacionHojaRuta(
          {
            estadoHojaRutaDoc: documento.hojaRutaDoc
              .estado as EstadoHojaRutaDocumento,
            id: documento.id,
            idHojaRuta: documento.hojaRutaDoc.idHojaRuta,
          },
          {
            tipo: participante.tipo,
            idTipo: idTipoParticipante,
          },
          usuarioAuditoria,
          transaction
        )
      }

      if (
        documento.estado === EstadoDocumento.ASOCIACION_RECHAZADA &&
        documento.hojaRutaDoc.estado === EstadoHojaRutaDocumento.RECHAZADO
      ) {
        return await this.enviarDocumentoAsociacionRechazado(
          {
            estado: documento.estado,
            idDocumento: documento.id,
            idHojaRuta: documento.hojaRutaDoc.idHojaRuta,
            cicloActual: documento.revisionDoc?.cicloActual || 1,
            idRevisionDoc: documento.revisionDoc?.id,
          },
          {
            idTipo: idTipoParticipante,
            tipo: participante.tipo,
          },
          usuarioAuditoria,
          transaction
        )
      }

      // PARTICIPANTES DEL DOCUMENTO
      const {
        participantes,
        participacionesAuditoria,
        participantePropietario,
      } = await this.obtenerParticipantesDocumento(
        idDocumento,
        documento.revisionDoc?.cicloActual || 1,
        usuarioAuditoria,
        idTipoParticipante,
        transaction
      )

      // REVISION DOC PROPIETARIO
      const { cicloActual, idRevisionDoc } =
        await this.crearActualizarRevisionDoc(
          {
            estado: documento.estado as EstadoDocumento,
            id: documento.id,
          },
          {
            ordenParticipacion: participantePropietario.ordenParticipacion,
            idParticipanteDoc: participantePropietario.id,
          },
          usuarioAuditoria,
          transaction
        )

      // REVISIONES DEL DOCUMENTO
      const revisiones = await this.obtenerRevisionesDocumento(
        cicloActual,
        idDocumento,
        participacionesAuditoria[0],
        transaction
      )

      if (!participantePropietario.idCargo) {
        throw new PreconditionFailedException(
          'No se pudo encontrar el cargo del usuario propietario'
        )
      }

      const {
        valores,
        resumen,
        derivacionAutomaticaConfigurada,
        archivosAdjuntosEliminar,
        archivosAdjuntosNuevos,
      } = await this.componentesDocumentoServicio.armarDatosDocumento(
        documento.datos.reduce((nuevoValor, dato) => {
          nuevoValor[dato.clave] = dato.valor.valor
          return nuevoValor
        }, {}),
        undefined,
        documento.id,
        plantillaDocumento,
        {
          id: documento.hojaRutaDoc.hojaRuta?.id,
          origen: documento.hojaRutaDoc.hojaRuta?.origen,
          estado: documento.hojaRutaDoc.hojaRuta?.estado as EstadoHojaRuta,
          compCite: {
            hojaRuta: documento.hojaRutaDoc.hojaRuta?.cite?.cite || undefined,
          },
        },
        true,
        documento.hojaRutaDoc.estado === EstadoHojaRutaDocumento.PENDIENTE
          ? TipoCreacionDocumento.ASOCIACION
          : TipoCreacionDocumento.CREAR,
        {
          idUsuarioPropietario: documento.idUsuarioPropietario,
          idTipo: participantePropietario.idCargo,
          tipoParticipate: ParamTipoParticipanteHR.CARGO,
          nombreTipo: participantePropietario.nombreCargo,
        },
        usuarioAuditoria,
        transaction
      )

      await this.componentesDocumentoService.generarDocumentoPlantilla(
        {
          idDocumento: documento.id,
          valores: valores,
          plantilla: documento.plantillaDoc.datosPlantilla,
          documentoTieneCite: false,
        },
        true,
        usuarioAuditoria,
        transaction
      )

      await this.documentoServicio.modificarDocumento(
        idDocumento,
        {
          estado: EstadoDocumento.EN_REVISION,
          valores,
          resumen,
        },
        idTipoParticipante,
        usuarioAuditoria,
        transaction
      )

      let siguientesParticipantes: ListaParticipantesDto[] = []

      for (const [index, participante] of participantes.entries()) {
        const revision = revisiones.find(
          (revision) =>
            revision.participanteDoc.idUsuario === participante.idUsuario &&
            revision.participanteDoc.idCargo === participante.idCargo &&
            revision.ordenParticipacion === participante.ordenParticipacion
        )

        if (!revision) {
          throw new PreconditionFailedException(
            'No se encontró la revisión del participante'
          )
        }

        if (revision.estado === EstadoRevision.PENDIENTE) {
          const participanteActual = participacionesAuditoria.find(
            (participante) =>
              participante.idUsuario === revision.participanteDoc.idUsuario &&
              participante.idCargo === revision.participanteDoc.idCargo
          )

          if (!participanteActual) continue

          // APROBAR REVISION
          await this.revisionDocServicio.marcarVistoBueno(
            revision.id,
            usuarioAuditoria,
            transaction
          )

          if (!participante.idCargo) {
            throw new PreconditionFailedException(
              Messages.PARTICIPANTE_NOT_FOUND
            )
          }

          await this.actualizarBandejaParticipanteDoc(
            {
              idHojaRuta: documento.hojaRutaDoc.idHojaRuta,
              id: documento.id,
            },
            {
              idTipo: participante.idCargo,
              tipo: ParamTipoParticipanteHR.CARGO,
              idUsuario: participante.idUsuario,
              esInterino: participante.participanteInterino,
            },
            {
              documentosEnRevision: [idDocumento],
              pendientes: [],
              ultimaTareaCompletada:
                documento.idUsuarioPropietario === participante.idUsuario
                  ? derivacionAutomaticaConfigurada
                    ? TareasCompletadasEnum.DOCUMENTO_ENVIADO_REVISION_DERIVACION_AUTOMATICA
                    : TareasCompletadasEnum.DOCUMENTO_ENVIADO_REVISION
                  : TareasCompletadasEnum.DOCUMENTO_REVISADO,
            },
            false,
            derivacionAutomaticaConfigurada,
            usuarioAuditoria,
            transaction
          )

          siguientesParticipantes = this.buscarSiguientesParticipantes(
            index,
            participantes,
            revisiones
          ) as ListaParticipantesDto[]
          break
        }
      }

      // PARTICIPACIONES DE LOS SIGUIENTES PARTICIPANTES
      await this.crearRevisionParticipantes(
        {
          idRevisionDoc: idRevisionDoc,
          idDocumento: documento.id,
          idHojaRuta: documento.hojaRutaDoc.idHojaRuta,
          cicloActual,
        },
        siguientesParticipantes,
        participantePropietario,
        // Se pone activo porque al revisar un documento ya asociado a la hoja de ruta debe poder visualizar los demás documentos
        documento.hojaRutaDoc.estado === EstadoHojaRutaDocumento.ACTIVO,
        usuarioAuditoria,
        transaction
      )

      // verificamos si el propietario es el siguiente
      const propietarioEsSiguiente = siguientesParticipantes.find((part) =>
        participacionesAuditoria.some(
          (partAuditoria) =>
            part.id === partAuditoria.id &&
            part.idCargo === partAuditoria.idCargo &&
            part.ordenParticipacion === partAuditoria.ordenParticipacion
        )
      )

      if (propietarioEsSiguiente) {
        await this.marcarVistoBueno(
          idDocumento,
          participante,
          realizarAccionComo,
          usuarioAuditoria,
          transaction
        )
      }

      await this.componentesDocumentoService.procesarArchivosAdjuntos(
        archivosAdjuntosNuevos,
        archivosAdjuntosEliminar
      )

      return idDocumento
    }

    return transaction
      ? await op(transaction)
      : await this.documentoServicio.runTransaction(op)
  }

  async marcarVistoBueno(
    idDocumento: string,
    participante: ParticipanteAuditoria,
    realizarAccionComo: RealizarAccionComo | undefined,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const { idTipoParticipante } = this.obtenerParticipanteAuditoria(
      `para aprobar un documento`,
      participante,
      realizarAccionComo
    )

    const op = async (transaction: EntityManager) => {
      await this.consultaUsuarioInterno.verificarCargoActivoUsuario(
        usuarioAuditoria,
        idTipoParticipante,
        'aprobar un documento',
        transaction
      )

      const documento =
        await this.documentoServicio.obtenerDocumentoParaGenerarPDF(
          idDocumento,
          transaction
        )

      if (!documento) {
        throw new PreconditionFailedException(Messages.DOCUMENTO_NOT_FOUND)
      }

      if (
        documento.estado !== EstadoDocumento.EN_REVISION &&
        documento.estado !== EstadoDocumento.PENDIENTE_ASOCIACION
      ) {
        throw new PreconditionFailedException(Messages.DOCUMENTO_REVISADO)
      }

      // VERIFICAMOS AL USUARIO PARTICIPANTE PARA_ASOCIACION
      await this.participanteAsociacionHojaRuta(
        {
          estadoHojaRutaDoc: documento.hojaRutaDoc
            .estado as EstadoHojaRutaDocumento,
          id: documento.id,
          idHojaRuta: documento.hojaRutaDoc.idHojaRuta,
        },
        {
          tipo: participante.tipo,
          idTipo: idTipoParticipante,
        },
        usuarioAuditoria,
        transaction
      )

      const cicloActual = documento.revisionDoc
        ? documento.revisionDoc?.cicloActual
        : 1
      const {
        participantes,
        participantePropietario,
        participacionesAuditoria,
      } = await this.obtenerParticipantesDocumento(
        idDocumento,
        cicloActual,
        usuarioAuditoria,
        idTipoParticipante,
        transaction
      )

      // REVISIONES DEL DOCUMENTO
      const revisiones = await this.obtenerRevisionesDocumento(
        cicloActual,
        idDocumento,
        participacionesAuditoria[0],
        transaction
      )

      // REVISION PENDIENTE SEA DEL USUARIO AUDITORIA
      const revisionPendienteUsuarioAuditoria = revisiones.find(
        (rev) =>
          rev.estado === EstadoRevision.PENDIENTE &&
          rev.participanteDoc.idUsuario === usuarioAuditoria &&
          rev.participanteDoc.idCargo === idTipoParticipante
      )

      if (!revisionPendienteUsuarioAuditoria) {
        throw new PreconditionFailedException(
          'El documento no tiene revisiones pendientes de su cargo.'
        )
      }

      let siguientesParticipantes: ListaParticipantesDto[] = []

      for (const [index, participante] of participantes.entries()) {
        const revision =
          revisionPendienteUsuarioAuditoria?.participanteDoc.idUsuario ===
            participante.idUsuario &&
          revisionPendienteUsuarioAuditoria?.participanteDoc.idCargo ===
            participante.idCargo &&
          revisionPendienteUsuarioAuditoria?.ordenParticipacion ===
            participante.ordenParticipacion

        if (!revision) continue

        if (!participante.idCargo) {
          throw new PreconditionFailedException(Messages.PARTICIPANTE_NOT_FOUND)
        }

        // APROBAR REVISION
        await this.revisionDocServicio.marcarVistoBueno(
          revisionPendienteUsuarioAuditoria.id,
          usuarioAuditoria,
          transaction
        )

        // CAMBIAR EN LA BANDEJA
        if (
          participantePropietario.idUsuario !== participante.idUsuario &&
          participantePropietario.idCargo !== participante.idCargo
        ) {
          await this.actualizarBandejaParticipanteDoc(
            {
              id: documento.id,
              idHojaRuta: documento.hojaRutaDoc.idHojaRuta,
            },
            {
              idUsuario: participante.idUsuario,
              idTipo: participante.idCargo,
              tipo: ParamTipoParticipanteHR.CARGO,
              esInterino: participante.participanteInterino,
            },
            {
              documentosEnRevision: [],
              pendientes: [],
              ultimaTareaCompletada: TareasCompletadasEnum.DOCUMENTO_REVISADO,
            },
            true,
            false,
            usuarioAuditoria,
            transaction
          )
        }

        if (
          participante.tipoParticipacion ===
            ParamTipoParticipacionDoc.PARA_ASOCIACION &&
          documento.estado === EstadoDocumento.EN_REVISION
        ) {
          await this.documentoServicio.actualizarEstado(
            idDocumento,
            EstadoDocumento.PENDIENTE_ASOCIACION,
            usuarioAuditoria,
            transaction
          )
        }

        siguientesParticipantes = this.buscarSiguientesParticipantes(
          index,
          participantes,
          revisiones
        ) as ListaParticipantesDto[]
        break
      }

      await this.crearRevisionParticipantes(
        {
          idRevisionDoc: documento.revisionDoc?.id,
          idDocumento: documento.id,
          idHojaRuta: documento.hojaRutaDoc.idHojaRuta,
          cicloActual,
        },
        siguientesParticipantes,
        participantePropietario,
        documento.hojaRutaDoc.estado === EstadoHojaRutaDocumento.ACTIVO,
        usuarioAuditoria,
        transaction
      )

      const revisionesPendientes =
        await this.revisionDocServicio.listarRevisionesPorDocumento(
          idDocumento,
          cicloActual,
          transaction
        )

      const aprobacionesPendientes = revisionesPendientes?.filter(
        (rev) => rev.estado === EstadoRevision.PENDIENTE
      )

      // BUSCAMOS EN SIGUIENTES PARTICIPANTES AL QUE SEA PARA_ASOCIACION
      const paraAsociacion = siguientesParticipantes.find(
        (part) =>
          part.tipoParticipacion === ParamTipoParticipacionDoc.PARA_ASOCIACION
      )

      if (paraAsociacion) {
        await this.documentoServicio.actualizarEstado(
          idDocumento,
          EstadoDocumento.PENDIENTE_ASOCIACION,
          usuarioAuditoria,
          transaction
        )
      }

      if (
        siguientesParticipantes.length === 0 &&
        aprobacionesPendientes?.length === 0
      ) {
        // COMPLETAR FLUJO FINAL DE UN DOCUMENTO EXTERNO PARA ENVIAR A OTRA ENTIDAD
        const componenteListaContactos =
          documento.plantillaDoc.datosPlantilla.componentes.find(
            (comp) =>
              comp.componente.etiqueta === EtiquetaComponente.listaContactos
          )

        if (componenteListaContactos) {
          const valorComponente = documento.datos.find(
            (dato) =>
              dato.clave ===
              `${componenteListaContactos?.componente.etiqueta}_${componenteListaContactos?.posicion}`
          )?.valor.valor as ValorListaContactoType

          for (const contacto of valorComponente.items) {
            if (!contacto.idEntidadGobBo) continue
            const solicitudSalienteExistente =
              await this.solicitudesSalientesRepositorio.buscarPorDocumento(
                idDocumento,
                transaction
              )

            if (solicitudSalienteExistente) continue

            await this.solicitudesSalientesRepositorio.crear(
              {
                idDocumento,
                idHojaRuta: documento.hojaRutaDoc.idHojaRuta,
                idTransaccion: uuid(),
                estaConGestor: false,
                estadoSolicitud: SolicitudesExternasSalidaEstado.PENDIENTE,
              },
              usuarioAuditoria,
              transaction
            )
          }
        }

        const valorAprobacion = {
          documento: {
            idDocumento: documento.id,
            resumen: documento.resumen,
            idUsuarioPropietario: documento.idUsuarioPropietario,
            datosPlantilla: documento.plantillaDoc.datosPlantilla,
            hojaRutaDoc: {
              estado: documento.hojaRutaDoc.estado as EstadoHojaRutaDocumento,
              idDerivacion: documento.hojaRutaDoc.idDerivacion,
            },
            datos: documento.datos,
          },
          hojaRuta: {
            id: documento.hojaRutaDoc.idHojaRuta,
            asunto: documento.hojaRutaDoc.hojaRuta.asunto,
            estado: documento.hojaRutaDoc.hojaRuta.estado as EstadoHojaRuta,
            cite: documento.hojaRutaDoc.hojaRuta.cite?.cite,
          },
        }

        const componenteDocumentoMasivo =
          documento.plantillaDoc.datosPlantilla.componentes.find(
            (comp) =>
              comp.componente.etiqueta === EtiquetaComponente.documentoMasivo
          )

        // SI EL DOCUMENTO ES MASIVO SE REALIZA UN FLUJO PARA ESE TIPO
        if (
          documento.plantillaDoc.datosPlantilla.tipo ===
            ParamTipoPlantilla.INTERNO_MASIVO ||
          componenteDocumentoMasivo
        ) {
          const enviarMasivamente = documento.datos.find(
            (dato) =>
              dato.clave ===
              `${componenteDocumentoMasivo?.componente.etiqueta}_${componenteDocumentoMasivo?.posicion}`
          )?.valor?.valor as ValorDocumentoMasivoType

          if (enviarMasivamente && enviarMasivamente.enviarMasivo) {
            const nuevosDocumentos =
              await this.flujoDocumentoInternoMasivoServicio.aprobarDocumentoInternoMasivo(
                documento.hojaRutaDoc.hojaRuta.origen,
                {
                  ...valorAprobacion.documento,
                  datosPlantilla: {
                    ...valorAprobacion.documento.datosPlantilla,
                    version: documento.plantillaDoc.version,
                    hashDatosPlantilla:
                      documento.plantillaDoc.hashDatosPlantilla,
                  },
                  cicloActual: documento.revisionDoc?.cicloActual || 1,
                },
                valorAprobacion.hojaRuta,
                participantePropietario,
                usuarioAuditoria,
                transaction
              )

            // CREAMOS EL REGISTRO DE APROBACIONES DE LOS PARTICIPANTES DE LOS DOCUMENTOS MASIVOS
            if (nuevosDocumentos.length > 0) {
              for (const nuevoDocumento of nuevosDocumentos) {
                await this.crearAprobacionesDocumento(
                  participantePropietario,
                  nuevoDocumento.participantes,
                  {
                    idDocumento: nuevoDocumento.idDocumento,
                    datos: nuevoDocumento.datosDocumento,
                  },
                  nuevoDocumento.plantilla,
                  usuarioAuditoria,
                  transaction
                )
              }
            }
            return nuevosDocumentos.map((doc) => doc.idDocumento)
          }
        }

        // REGISTRAMOS LAS APROBACIONES DE LOS PARTICIPANTES PARA PODER FIRMAR EL DOCUMENTO
        await this.aprobacionUltimoParticipanteDocumento(
          valorAprobacion.documento,
          valorAprobacion.hojaRuta,
          participantePropietario,
          participantes,
          usuarioAuditoria,
          transaction
        )

        for (const participante of participantes) {
          // ELIMINAMOS LA TAREA DEL DOCUMENTO A TODOS LOS PARTICIPANTES
          await this.participanteHojaRutaServicio.actualizarTareasParticipanteHRDocumento(
            {
              idDocumentoTareaCompletado: documento.id,
              participeEnHojaRuta: true,
              ...(participantePropietario.idUsuario ===
                participante.idUsuario &&
                participantePropietario.idCargo === participante.idCargo && {
                  tareasHR: {
                    pendientes: [],
                    ultimaTareaCompletada:
                      TareasCompletadasEnum.GENERE_DOCUMENTO,
                    documentosEnRevision: [],
                  },
                }),
            },
            {
              idHojaRuta: documento.hojaRutaDoc.idHojaRuta,
              idUsuario: participante.idUsuario,
              idTipoParticipante: participante.idCargo || '0',
              tipoParticipante: ParamTipoParticipanteHR.CARGO,
              participanteInterino: participante.participanteInterino,
            },
            usuarioAuditoria,
            transaction
          )
        }

        // BUSCAMOS EL COMPONENTE PARA RESPUESTA AL CIUDADANO
        const componenteRespuestaCiudadano =
          documento.plantillaDoc.datosPlantilla.componentes.find(
            (comp) =>
              comp.componente.etiqueta === EtiquetaComponente.respuestaCiudadano
          )
        if (componenteRespuestaCiudadano) {
          await this.respuestaCiudadanoServicio.marcarDocumentoComoRespuestaAlCiudadano(
            {
              idHojaRuta: documento.hojaRutaDoc.idHojaRuta,
              plantilla: documento.plantillaDoc.datosPlantilla,
              id: documento.id,
              datos: documento.datos.map((dato) => ({
                clave: dato.clave,
                valor: dato.valor,
              })),
            },
            participantePropietario.idUsuario,
            transaction
          )
        }

        // DEPENDIENDO AL TIPO DE PLANTILLA SE CUMPLE UN FLUJO POR EL MISMO
        if (
          documento.plantillaDoc.datosPlantilla.tipo ===
          ParamTipoPlantilla.ANULACION
        ) {
          await this.flujoAnulacionDocumentoServicio.anularDocumento(
            documento.plantillaDoc.datosPlantilla.tipo,
            {
              id: documento.id,
              idPropietarioDocumento: documento.idUsuarioPropietario,
              datosPlantilla: documento.plantillaDoc.datosPlantilla,
              datosDocumento: documento.datos,
            },
            usuarioAuditoria,
            transaction
          )
        }
      }
    }

    return transaction
      ? await op(transaction)
      : await this.documentoServicio.runTransaction(op)
  }

  async observarDocumento(
    idDocumento: string,
    datos: ObservacionDocumentoDto,
    participante: ParticipanteAuditoria,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const { idTipoParticipante, nombreTipo } =
      this.obtenerParticipanteAuditoria(
        `para observar el documento`,
        participante,
        datos.realizarAccionComo
      )

    // VALIDACIONES
    const cargoUsuario =
      await this.consultaUsuarioInterno.verificarCargoActivoUsuario(
        usuarioAuditoria,
        idTipoParticipante,
        'observar el documento'
      )

    if (!datos.observacion && !datos.observacionesComponentes) {
      throw new PreconditionFailedException(
        'Debe ingresar una observación valida.'
      )
    }

    if (datos.observacion?.trim().length === 0) {
      throw new PreconditionFailedException(
        'Debe ingresar una observación valida.'
      )
    }

    const documento = await this.documentoServicio.obtenerPorId(idDocumento)

    if (!documento) {
      throw new PreconditionFailedException(Messages.DOCUMENTO_NOT_FOUND)
    }

    if (
      documento.estado !== EstadoDocumento.EN_REVISION &&
      documento.estado !== EstadoDocumento.PENDIENTE_ASOCIACION
    ) {
      throw new PreconditionFailedException(Messages.DOCUMENTO_REVISADO)
    }

    if (!documento.revisionDoc) {
      throw new PreconditionFailedException(
        Messages.DOCUMENTO_NOT_REVISIONES_PENDIENTES
      )
    }

    const observaciones: Record<string, string> = {}

    if (datos.observacion) {
      observaciones['general'] = datos.observacion
    }

    if (datos.observacionesComponentes) {
      // VERIFICAMOS QUE EXISTA LOS COMPONENTES DONDE SE HACE LA OBSERVACIÓN
      const componentesDoc = documento.plantillaDoc.datosPlantilla.componentes

      for (const [key, value] of Object.entries(
        datos.observacionesComponentes
      )) {
        const componente = componentesDoc.find(
          (comp) => `${comp.componente.etiqueta}_${comp.posicion}` === key
        )

        if (!componente) {
          const nombreCom = componentesDoc.find(
            (item) => item.componente.etiqueta === key.split('_')[0]
          )

          throw new PreconditionFailedException(
            `Hubo un problema para registrar la observación en el componente ${nombreCom?.componente.nombre}.`
          )
        }

        if (!value || value.trim().length === 0) {
          throw new PreconditionFailedException(
            `Debe ingresar una observación valida en el componente ${componente.componente.etiqueta}.`
          )
        }
        observaciones[key] = value
      }
    }

    const cicloActual = documento.revisionDoc?.cicloActual || 1
    const { participantes, participacionesAuditoria, participantePropietario } =
      await this.obtenerParticipantesDocumento(
        idDocumento,
        cicloActual,
        usuarioAuditoria,
        idTipoParticipante
      )

    if (participacionesAuditoria.length === 0) {
      throw new PreconditionFailedException(Messages.PARTICIPANTE_NOT_FOUND)
    }

    // REVISIONES DEL DOCUMENTO
    const revisiones = await this.obtenerRevisionesDocumento(
      cicloActual,
      idDocumento,
      participacionesAuditoria[0]
    )

    // FILTRAMOS A LOS PARTICIPANTES QUE NO SEAN EL PROPIETARIO
    const participantesRevision = participantes.filter(
      (part) =>
        participantePropietario.idCargo !== part.idCargo &&
        participantePropietario.idUsuario !== part.idUsuario
    )

    const op = async (transaction: EntityManager) => {
      // OPERACIONES
      for (const usuarioParticipante of participantesRevision) {
        const revision = revisiones.find(
          (rev) =>
            rev.participanteDoc.idUsuario === usuarioParticipante.idUsuario &&
            rev.participanteDoc.idCargo === usuarioParticipante.idCargo &&
            rev.ordenParticipacion === usuarioParticipante.ordenParticipacion &&
            (rev.estado === EstadoRevision.PENDIENTE ||
              rev.estado === EstadoRevision.APROBADO)
        )

        if (!revision) continue

        if (!usuarioParticipante.idCargo || !participantePropietario.idCargo) {
          throw new PreconditionFailedException(Messages.PARTICIPANTE_NOT_FOUND)
        }

        // ACTUALIZAMOS LA BANDEJA DE LOS USUARIOS QUE PARTICIPARON EN LA REVISIÓN DEL DOCUMENTO
        if (
          usuarioParticipante.idUsuario !== usuarioAuditoria &&
          usuarioParticipante.idCargo &&
          usuarioParticipante.idUsuario !== documento.idUsuarioPropietario &&
          // SI SE RECHAZA EN LA ASOCIACIÓN NO SE ACTUALIZA LA BANDEJA
          documento.estado !== EstadoDocumento.PENDIENTE_ASOCIACION
        ) {
          const participanteHojaRuta =
            await this.participanteHojaRutaServicio.buscarParticipanteHojaRuta(
              documento.hojaRutaDoc.idHojaRuta,
              {
                tipo: ParamTipoParticipanteHR.CARGO,
                idTipo: usuarioParticipante.idCargo,
                idUsuario: usuarioParticipante.idUsuario,
              },
              transaction
            )

          if (!participanteHojaRuta) {
            continue
          }

          // SI NO PARTICIPO EN LA HOJA DE RUTA INACTIVO SU PARTICIPACIÓN EN LA HR
          const documentosActuales =
            participanteHojaRuta.documentosEnLosQueParticipe?.filter(
              (doc) => doc !== idDocumento
            )

          const { inactivarParticipante, participeEnHR } =
            this.participanteHojaRutaServicio.verificarSiParticipeEnHojaDeRuta(
              documentosActuales || [],
              participanteHojaRuta
            )

          await this.participanteHojaRutaServicio.actualizarParticipanteHojaRuta(
            participanteHojaRuta?.id,
            {
              estado: inactivarParticipante
                ? EstadoParticipanteHojaRuta.INACTIVO
                : EstadoParticipanteHojaRuta.ACTIVO,
              documentosEnLosQueParticipe: documentosActuales,
              participeEnHojaRuta: participeEnHR,
            },
            usuarioAuditoria,
            transaction
          )
        }

        const verificarRevisionParticipante = participacionesAuditoria.find(
          (participante) =>
            participante.idUsuario === usuarioParticipante.idUsuario &&
            participante.idCargo === usuarioParticipante.idCargo
        )

        if (!verificarRevisionParticipante) {
          // Hay revisiones pendientes que no son del usuario actual
          continue
        }

        if (revision.estado === EstadoRevision.PENDIENTE) {
          await this.revisionDocServicio.registrarObservacion(
            revision.id,
            observaciones,
            usuarioAuditoria,
            transaction
          )

          // ACTUALIZAMOS LA BANDEJA DEL USUARIO QUE OBSERVO EL DOCUMENTO
          await this.participanteHojaRutaServicio.actualizarParticipanteDocumentoObservado(
            documento.id,
            documento.hojaRutaDoc.idHojaRuta,
            {
              idUsuario: usuarioParticipante.idUsuario,
              idTipo: usuarioParticipante.idCargo,
              tipo: ParamTipoParticipanteHR.CARGO,
            },
            usuarioAuditoria,
            transaction
          )

          const hojaRutaEstaConParticipantePropietario: boolean =
            await this.verificarSiHojaRutaEstaConParticipante(
              documento.hojaRutaDoc.idHojaRuta,
              participantePropietario.idUsuario,
              participantePropietario.idCargo,
              transaction
            )

          // CAMBIAR EN LA BANDEJA DEL PARTICIPANTE PROPIETARIO
          await this.participanteHojaRutaServicio.actualizarCrearBandejaParticipanteHRDocumento(
            {
              bandeja: ParamBandeja.HOJAS_RUTA_PENDIENTES,
              estaConmigo: hojaRutaEstaConParticipantePropietario,
              tareasHR: {
                pendientes: [
                  {
                    tarea:
                      documento.estado === EstadoDocumento.PENDIENTE_ASOCIACION
                        ? TareasHojaRutaEnum.REVISAR_DOCUMENTO_RECHAZADO
                        : TareasHojaRutaEnum.REVISAR_DOCUMENTO_OBSERVADO,
                    idDocumento: documento.id,
                    usuario: {
                      idUsuario: usuarioAuditoria,
                      nombrePersona: cargoUsuario.usuario.persona
                        ? UtilService.armarNombreCompleto(
                            cargoUsuario.usuario.persona
                          )
                        : '',
                      nombreParticipante: nombreTipo,
                      idTipoParticipante: idTipoParticipante,
                      tipoParticipante: participante.tipo,
                      fechaAsignacion: dayjs().toDate(),
                    },
                  },
                ],
                ultimaTareaCompletada: null,
                documentosEnRevision: [],
              },
              idDocumentoTareaCompletado: documento.id,
              documentosEnLosQueParticipe: [documento.id],
              derivacionAutomaticaConfigurada: false,
            },
            {
              idHojaRuta: documento.hojaRutaDoc.idHojaRuta,
              idUsuario: participantePropietario.idUsuario,
              idTipoParticipante: participantePropietario.idCargo,
              tipoParticipante: ParamTipoParticipanteHR.CARGO,
              participanteInterino:
                participantePropietario.tipoAsignacionCargo ===
                ParamTipoAsignacionCargo.INTERINO,
            },
            usuarioAuditoria,
            transaction
          )
        }
      }

      const estadoDocumento =
        documento.estado === EstadoDocumento.PENDIENTE_ASOCIACION
          ? EstadoDocumento.ASOCIACION_RECHAZADA
          : EstadoDocumento.OBSERVADO

      if (estadoDocumento === EstadoDocumento.ASOCIACION_RECHAZADA) {
        // ACTUALIZAMOS LA RELACIÓN HOJA RUTA DOCUMENTO
        await this.hojaRutaServicio.actualizarAsociacionDocumento(
          {
            estado: EstadoHojaRutaDocumento.RECHAZADO,
          },
          documento.hojaRutaDoc.idHojaRuta,
          documento.id,
          usuarioAuditoria,
          transaction
        )
      }

      return await this.documentoServicio.actualizarEstado(
        documento.id,
        estadoDocumento,
        usuarioAuditoria,
        transaction
      )
    }

    return transaction
      ? await op(transaction)
      : await this.documentoServicio.runTransaction(op)
  }
  // #endregion

  // #region REVISIONES DOCUMENTO
  /**
   * Creamos o actualizamos el ciclo de revisión del documento
   * @param documento {object} Datos del documento
   * @param propietario {object} Participante propietario del documento
   * @param usuarioAuditoria {string} Usuario de auditoria
   * @param transaction
   * */
  private async crearActualizarRevisionDoc(
    documento: {
      estado: EstadoDocumento
      id: string
    },
    propietario: {
      ordenParticipacion: number
      idParticipanteDoc: string
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    let idRevisionDoc: string | undefined
    let cicloActual: number = 1
    const revisionDoc =
      await this.revisionDocServicio.buscarRevisionDocPorIdDocumento(
        documento.id,
        transaction
      )
    idRevisionDoc = revisionDoc?.id
    if (
      documento.estado === EstadoDocumento.OBSERVADO ||
      documento.estado === EstadoDocumento.ASOCIACION_RECHAZADA
    ) {
      if (!revisionDoc) {
        throw new PreconditionFailedException(
          'No se encontró la revision del documento'
        )
      }
      cicloActual = revisionDoc.cicloActual + 1
      await this.revisionDocServicio.actualizarCicloRevisionDoc(
        revisionDoc.cicloActual + 1,
        revisionDoc.id,
        usuarioAuditoria,
        transaction
      )
    }

    if (cicloActual !== revisionDoc?.cicloActual) {
      const revisionPropietario = await this.revisionDocServicio.crearRevision(
        {
          ordenParticipacion: propietario.ordenParticipacion,
          nroCiclo: cicloActual,
          idParticipanteDoc: propietario.idParticipanteDoc,
          idRevisionDoc: idRevisionDoc,
          idDocumento: documento.id,
        },
        usuarioAuditoria,
        transaction
      )
      idRevisionDoc = revisionPropietario.idRevisionDoc
    }
    return { cicloActual: cicloActual, idRevisionDoc }
  }

  /**
   * Creamos la revisión de un grupo de participantes además de actualizar la bandeja si corresponde
   * @param datos {object} Datos de la bandeja de participantes
   * @param siguientesParticipantes {array} Lista de participantes
   * @param participantePropietario {object} Participante propietario del documento
   * @param participanEnHr {boolean} Indican si participan en la hoja de ruta o solo en la revisión de un documento que se está asociando
   * @param usuarioAuditoria {string} Usuario de auditoria
   * @param transaction
   * */
  private async crearRevisionParticipantes(
    datos: BandejaParticipantesDocumentoType,
    siguientesParticipantes: ListaParticipantesDto[],
    participantePropietario: ParticipantePropietarioDocType,
    participanEnHr: boolean,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const { idRevisionDoc, idDocumento, cicloActual, idHojaRuta } = datos
    for (const participante of siguientesParticipantes) {
      if (!participante.idCargo) {
        throw new PreconditionFailedException(Messages.PARTICIPANTE_NOT_FOUND)
      }

      const datosRevision = {
        ordenParticipacion: participante.ordenParticipacion,
        nroCiclo: cicloActual,
        idParticipanteDoc: participante.id,
        idRevisionDoc: idRevisionDoc,
        idDocumento: idDocumento,
      }

      await this.revisionDocServicio.crearRevision(
        datosRevision,
        usuarioAuditoria,
        transaction
      )

      const participanteEsPropietario =
        participante.idUsuario === participantePropietario.idUsuario &&
        participante.idCargo === participantePropietario.idCargo

      if (!participanteEsPropietario) {
        const hojaRutaEstaConParticipante: boolean =
          await this.verificarSiHojaRutaEstaConParticipante(
            datos.idHojaRuta,
            participante.idUsuario,
            participante.idCargo,
            transaction
          )

        await this.participanteHojaRutaServicio.actualizarCrearBandejaParticipanteHRDocumento(
          {
            bandeja: ParamBandeja.HOJAS_RUTA_PENDIENTES,
            estaConmigo: hojaRutaEstaConParticipante,
            tareasHR: {
              pendientes: [
                {
                  tarea:
                    participante.tipoParticipacion ===
                    ParamTipoParticipacionDoc.PARA_ASOCIACION
                      ? TareasHojaRutaEnum.REVISAR_DOCUMENTO_ASOCIACION
                      : TareasHojaRutaEnum.REVISAR_DOCUMENTO,
                  idDocumento: idDocumento,
                  usuario: {
                    idUsuario: usuarioAuditoria,
                    nombrePersona: participantePropietario.nombrePersona || '',
                    nombreParticipante:
                      participantePropietario.nombreCargo || '',
                    idTipoParticipante: participante.idCargo,
                    fechaAsignacion: dayjs().toDate(),
                    tipoParticipante: ParamTipoParticipanteHR.CARGO,
                  },
                },
              ],
              documentosEnRevision: [],
              ultimaTareaCompletada: null,
            },
            idDocumentoTareaCompletado: idDocumento,
            participeEnHR: participanEnHr,
            estadoParticipanteHR: EstadoParticipanteHojaRuta.ACTIVO,
            documentosEnLosQueParticipe:
              participante.tipoParticipacion !==
              ParamTipoParticipacionDoc.PARA_ASOCIACION
                ? [idDocumento]
                : undefined,
            derivacionAutomaticaConfigurada: false,
          },
          {
            idHojaRuta: idHojaRuta,
            idUsuario: participante.idUsuario,
            idTipoParticipante: participante.idCargo,
            tipoParticipante: ParamTipoParticipanteHR.CARGO,
            participanteInterino: participante.participanteInterino,
          },
          usuarioAuditoria,
          transaction
        )
      }
    }
  }

  /**
   * Participante parar asociación de un documento a una hoja de ruta
   * @param documento {object} Datos del documento
   * @param participante {object} Participante
   * @param usuarioAuditoria {string} Usuario de auditoria
   * @param transaction
   */
  async participanteAsociacionHojaRuta(
    documento: {
      id: string
      estadoHojaRutaDoc: EstadoHojaRutaDocumento
      idHojaRuta: string
    },
    participante: {
      idTipo: string
      tipo: string
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    if (
      documento.estadoHojaRutaDoc === EstadoHojaRutaDocumento.RECHAZADO ||
      documento.estadoHojaRutaDoc === EstadoHojaRutaDocumento.PENDIENTE
    ) {
      const participanteConHojaRuta =
        await this.participanteHojaRutaServicio.buscarParticipanteQueTieneHojaRuta(
          documento.idHojaRuta,
          transaction
        )

      if (!participanteConHojaRuta) {
        throw new PreconditionFailedException(
          `El participante que tiene la hoja de ruta no existe o no contiene un estado valido.`
        )
      }

      const hojaRutaEstaConUsuarioAuditoria =
        participanteConHojaRuta?.idTipoParticipante === participante.idTipo &&
        participanteConHojaRuta?.tipoParticipante === participante.tipo &&
        participanteConHojaRuta?.idUsuario === usuarioAuditoria

      if (!hojaRutaEstaConUsuarioAuditoria) {
        const datosParticipanteDocumento: CrearParticipanteDocDto = {
          tipoParticipacion: ParamTipoParticipacionDoc.PARA_ASOCIACION,
          ordenParticipacion: 1,
          idUsuario: participanteConHojaRuta?.idUsuario || '0',
          idCargo: participanteConHojaRuta?.idTipoParticipante,
          participanteInterino: participanteConHojaRuta.participanteInterino,
          idDocumento: documento.id,
          bandeja: ParamBandeja.DOCUMENTOS_PENDIENTES,
        }

        await this.documentoServicio.crearActualizarParticipanteAsociacionDoc(
          datosParticipanteDocumento,
          usuarioAuditoria,
          transaction
        )
      }
    }
  }

  /**
   * Manejamos la lógica del último participante que debe revisar un documento
   * @param documento {object} Datos del documento
   * @param hojaRuta {object} Datos de la hoja de ruta
   * @param propietarioDoc {object} Participante propietario del documento
   * @param participantes {array} Lista de participantes
   * @param usuarioAuditoria {string} Usuario de auditoria
   * @param transaction
   */
  private async aprobacionUltimoParticipanteDocumento(
    documento: DocumentoFlujoAprobacionType,
    hojaRuta: {
      id: string
      estado: EstadoHojaRuta
      cite: string | undefined
    },
    propietarioDoc: ParticipantePropietarioDocType,
    participantes: ParticipanteDoc[],
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    if (
      hojaRuta.estado !== EstadoHojaRuta.EN_PROCESO &&
      hojaRuta.estado !== EstadoHojaRuta.NUEVO &&
      hojaRuta.estado !== EstadoHojaRuta.CREADO
    ) {
      throw new PreconditionFailedException(
        `Ya no se puede asociar el documento debido a que la hoja de ruta ya no existe o no contiene un estado valido.`
      )
    }

    if (!propietarioDoc.idRegional || !propietarioDoc.idOrganismo) {
      throw new PreconditionFailedException(
        'No se pudo encontrar el organismo del usuario propietario.'
      )
    }

    if (!propietarioDoc.idCargo || !propietarioDoc.nombreCargo) {
      throw new PreconditionFailedException(
        'No se pudo encontrar el cargo de usuario propietario del documento.'
      )
    }

    let citeHojaRuta: string | undefined
    if (!hojaRuta.cite) {
      const { nuevoCite, idCite } =
        await this.gestorCiteServicio.generarCiteHojaRuta(
          hojaRuta.id,
          {
            idRegional: propietarioDoc.idRegional
              ? propietarioDoc.idRegional
              : undefined,
            origen: OrigenCite.INTERNO,
            copia: false,
          },
          usuarioAuditoria,
          transaction
        )

      await this.hojaRutaServicio.actualizarHojaRuta(
        hojaRuta.id,
        {
          idCite: idCite.id,
          estado: EstadoHojaRuta.CREADO,
          fechaSolicitud: dayjs().toDate(),
        },
        usuarioAuditoria,
        transaction
      )
      citeHojaRuta = nuevoCite
    } else {
      citeHojaRuta = hojaRuta.cite
    }

    // ACTUALIZAMOS EL CITE DEL DOCUMENTO APROBADO
    await this.componentesDocumentoService.actualizarCompCiteDocumento(
      {
        id: documento.idDocumento,
        plantilla: documento.datosPlantilla,
        idOrganismo: propietarioDoc.idOrganismo,
        resumen: documento.resumen,
        estado: EstadoDocumento.REVISADO,
        idRegional: propietarioDoc.idRegional,
      },
      citeHojaRuta,
      documento.hojaRutaDoc.estado === EstadoHojaRutaDocumento.PENDIENTE
        ? TipoCreacionDocumento.ASOCIACION
        : TipoCreacionDocumento.CREAR,
      {
        idUsuarioPropietario: documento.idUsuarioPropietario,
        idTipo: propietarioDoc.idCargo,
        tipoParticipate: ParamTipoParticipanteHR.CARGO,
        nombreTipo: propietarioDoc.nombreCargo,
      },
      usuarioAuditoria,
      transaction
    )

    const participantePropietarioInfo: ParticipanteAuditoria = {
      datosParticipante: [
        {
          tipo: ParamTipoParticipanteHR.CARGO,
          nombreTipo: propietarioDoc.nombreCargo,
          idTipo: propietarioDoc.idCargo,
          organismo: propietarioDoc.idOrganismo,
          regional: propietarioDoc.idRegional,
          esMAE: propietarioDoc.esMAE,
          estadoAsignacionCargo: propietarioDoc.estadoAsignacionCargo,
          tipoAsignacionCargo: propietarioDoc.tipoAsignacionCargo,
        },
      ],
      tipo: ParamTipoParticipanteHR.CARGO,
    }

    await this.derivacionAutomaticaDocHR(
      documento,
      hojaRuta.id,
      participantePropietarioInfo,
      {
        id: documento.idUsuarioPropietario,
        idTipo: propietarioDoc.idCargo,
        realizarAccionComo: propietarioDoc.tipoAsignacionCargo,
      },
      usuarioAuditoria,
      transaction
    )

    await this.crearAprobacionesDocumento(
      propietarioDoc,
      participantes,
      {
        idDocumento: documento.idDocumento,
        datos: documento.datos,
      },
      documento.datosPlantilla,
      usuarioAuditoria,
      transaction
    )
  }

  /**
   * Derivación automática de un documento si corresponde o la actualización de la bandeja del usuario propietario
   * @param documento {object} Datos del documento
   * @param idHojaRuta {string} Id de la hoja de ruta
   * @param propietarioParticipante Datos del propietario del documento
   * @param usuarioPropietarioDoc {object} Usuario propietario del documento
   * @param usuarioAuditoria {string} Usuario de auditoria
   * @param transaction
   * @private
   */
  private async derivacionAutomaticaDocHR(
    documento: DocumentoFlujoAprobacionType,
    idHojaRuta: string,
    propietarioParticipante: ParticipanteAuditoria,
    usuarioPropietarioDoc: {
      id: string // id_usuario
      idTipo: string | null // cargo del usuario
      realizarAccionComo: RealizarAccionComo | undefined
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    if (
      !documento.hojaRutaDoc.idDerivacion ||
      documento.hojaRutaDoc.estado !== EstadoHojaRutaDocumento.ACTIVO
    ) {
      const ultimaDerivacion =
        await this.derivacionServicio.obtenerUltimaDerivacion(
          idHojaRuta,
          transaction
        )
      await this.hojaRutaServicio.actualizarAsociacionDocumento(
        {
          estado: EstadoHojaRutaDocumento.ACTIVO,
          idDerivacion: ultimaDerivacion?.id,
        },
        idHojaRuta,
        documento.idDocumento,
        usuarioAuditoria,
        transaction
      )
    }

    const participanteConHojaRuta =
      await this.participanteHojaRutaServicio.buscarParticipanteQueTieneHojaRuta(
        idHojaRuta,
        transaction
      )

    // BUSCAMOS SI EL DOCUMENTO TIENE EL COMPONENTE DE DERIVACIÓN AUTOMÁTICA
    const compDerivacionPlantilla = documento.datosPlantilla.componentes.find(
      (comp) => {
        return (
          comp.componente.etiqueta === EtiquetaComponente.derivacionAutomatica
        )
      }
    )

    if (compDerivacionPlantilla) {
      const valorComponenteDerivacionAutomatica: ValorDerivacionAutomatica =
        documento.datos.find((dato) => {
          return (
            dato.clave ===
            `${compDerivacionPlantilla.componente.etiqueta}_${compDerivacionPlantilla.posicion}`
          )
        })?.valor.valor as ValorDerivacionAutomatica

      if (
        valorComponenteDerivacionAutomatica &&
        valorComponenteDerivacionAutomatica.derivacionAutomatica
      ) {
        const derivacionAutomatica: DestinatarioDerivacionItem[] | undefined =
          valorComponenteDerivacionAutomatica.derivarA

        if (derivacionAutomatica && derivacionAutomatica.length > 0) {
          if (
            !participanteConHojaRuta ||
            (participanteConHojaRuta.idUsuario !== usuarioPropietarioDoc.id &&
              participanteConHojaRuta.idTipoParticipante !==
                usuarioPropietarioDoc.idTipo)
          ) {
            throw new PreconditionFailedException(
              'No se pudo completar la derivación automática del documento debido a que el propietario del documento no tiene la hoja de ruta en su poder.'
            )
          }

          const derivaciones: DerivacionesHojaRutaDto[] = []
          for (const derivacion of derivacionAutomatica) {
            if (!derivacion.tipoDerivacion) {
              throw new PreconditionFailedException(
                'No se puede derivar sin tipo de derivación.'
              )
            }

            if (!derivacion.proveido) {
              throw new PreconditionFailedException(
                'No se puede derivar sin proveído.'
              )
            }

            if (
              derivacion.destinatario.tipo === ParamTipoParticipanteHR.CARGO
            ) {
              if (
                !derivacion.destinatario.idUsuario ||
                !derivacion.destinatario.idTipo ||
                participanteConHojaRuta.tipoParticipante !==
                  ParamTipoParticipanteHR.CARGO
              ) {
                throw new PreconditionFailedException(
                  'No se puede derivar a un usuario sin cargo.'
                )
              }
            }

            derivaciones.push({
              destinatario: {
                idTipo: derivacion.destinatario.idTipo,
                tipo: ParamTipoParticipanteHR[derivacion.destinatario.tipo],
                cargoInterino: derivacion.destinatario.cargoInterino,
                idUsuario: derivacion.destinatario.idUsuario || null,
                nombre: derivacion.destinatario.nombre,
                titulo: derivacion.destinatario.titulo || '',
              },
              proveido: derivacion.proveido,
              otroProveido: derivacion.proveido || '',
              plazoAtencion: derivacion.plazoAtencion
                ? dayjs(derivacion.plazoAtencion).toDate()
                : null,
              tipoDerivacion: derivacion.tipoDerivacion,
              idDocumentoPrincipal: documento.idDocumento,
              idUsuarioAtencion:
                derivacion.destinatario.tipo === ParamTipoParticipanteHR.CARGO
                  ? derivacion.destinatario.idUsuario
                  : null,
            })
          }

          if (!usuarioPropietarioDoc.idTipo) {
            throw new PreconditionFailedException(
              'No se pudo encontrar el cargo del usuario propietario del documento.'
            )
          }

          return await this.derivacionServicio.derivarHojaRuta(
            derivaciones,
            idHojaRuta,
            propietarioParticipante,
            usuarioPropietarioDoc.realizarAccionComo,
            OrigenCite.INTERNO,
            usuarioPropietarioDoc.id,
            transaction
          )
        }
      }
    }

    // SI NO TIENE DERIVACIÓN AUTOMÁTICA
    if (
      participanteConHojaRuta &&
      participanteConHojaRuta.idUsuario === usuarioAuditoria &&
      participanteConHojaRuta.idTipoParticipante ===
        usuarioPropietarioDoc.idTipo &&
      participanteConHojaRuta.tipoParticipante === ParamTipoParticipanteHR.CARGO
    ) {
      // ACTUALIZAMOS LA BANDEJA DEL PARTICIPANTE
      await this.participanteHojaRutaServicio.actualizarCrearBandejaParticipanteHRDocumento(
        {
          bandeja: ParamBandeja.HOJAS_RUTA_PENDIENTES,
          estaConmigo: true,
          idDocumentoTareaCompletado: documento.idDocumento,
          participeEnHR: true,
          tareasHR: {
            pendientes: [],
            documentosEnRevision: [],
            ultimaTareaCompletada: TareasCompletadasEnum.GENERE_DOCUMENTO,
          },
          documentosEnLosQueParticipe: [documento.idDocumento],
          derivacionAutomaticaConfigurada: false,
        },
        {
          idHojaRuta: idHojaRuta,
          idUsuario: usuarioAuditoria,
          idTipoParticipante: usuarioPropietarioDoc.idTipo,
          tipoParticipante: ParamTipoParticipanteHR.CARGO,
          participanteInterino:
            usuarioPropietarioDoc.realizarAccionComo ===
            ParamTipoAsignacionCargo.INTERINO,
        },
        usuarioAuditoria,
        transaction
      )
    } else if (
      participanteConHojaRuta &&
      participanteConHojaRuta.idUsuario === documento.idUsuarioPropietario &&
      participanteConHojaRuta.idTipoParticipante ===
        usuarioPropietarioDoc.idTipo &&
      participanteConHojaRuta.tipoParticipante === ParamTipoParticipanteHR.CARGO
    ) {
      // ACTUALIZAMOS LA BANDEJA DEL USUARIO PROPIETARIO
      await this.participanteHojaRutaServicio.actualizarCrearBandejaParticipanteHRDocumento(
        {
          bandeja: ParamBandeja.HOJAS_RUTA_PENDIENTES,
          estaConmigo: true,
          idDocumentoTareaCompletado: documento.idDocumento,
          participeEnHR: true,
          tareasHR: {
            documentosEnRevision: [],
            pendientes: [],
            ultimaTareaCompletada: TareasCompletadasEnum.GENERE_DOCUMENTO,
          },
          documentosEnLosQueParticipe: [documento.idDocumento],
          derivacionAutomaticaConfigurada: false,
        },
        {
          idHojaRuta: idHojaRuta,
          idUsuario: documento.idUsuarioPropietario,
          idTipoParticipante: usuarioPropietarioDoc.idTipo,
          tipoParticipante: ParamTipoParticipanteHR.CARGO,
          participanteInterino:
            usuarioPropietarioDoc.realizarAccionComo ===
            ParamTipoAsignacionCargo.INTERINO,
        },
        usuarioAuditoria,
        transaction
      )
    }
  }
  // #endregion

  /**
   * Verificamos si la hoja de ruta está con el participante que está realizando la acción
   * @param idHojaRuta {string} Id de la hoja de ruta
   * @param usuarioAuditoria {string} Usuario de auditoria
   * @param idTipoParticipante {string} Id del tipo de participante
   * @param transaction {EntityManager} Transacción
   * @private
   */
  private async verificarSiHojaRutaEstaConParticipante(
    idHojaRuta: string,
    usuarioAuditoria: string,
    idTipoParticipante: string,
    transaction: EntityManager
  ) {
    const participanteConHojaRuta =
      await this.participanteHojaRutaServicio.buscarParticipanteQueTieneHojaRuta(
        idHojaRuta,
        transaction
      )

    let hojaRutaEstaConParticipante = false

    if (
      participanteConHojaRuta &&
      participanteConHojaRuta.idUsuario === usuarioAuditoria &&
      participanteConHojaRuta.idTipoParticipante === idTipoParticipante &&
      participanteConHojaRuta.tipoParticipante === ParamTipoParticipanteHR.CARGO
    ) {
      hojaRutaEstaConParticipante = true
    }

    return hojaRutaEstaConParticipante
  }

  // #region PARTICIPANTES
  private buscarSiguientesParticipantes(
    posicionActual: number,
    participantes: ListaParticipantesDto[],
    revisiones: any[]
  ) {
    if (posicionActual >= participantes.length - 1) return []

    const participanteActual = participantes[posicionActual]

    const participanteActualEsPropietario =
      participanteActual.tipoParticipacion ===
      ParamTipoParticipacionDoc.PROPIETARIO

    if (participanteActualEsPropietario)
      return participantes.filter(
        (p, index) =>
          p.tipoParticipacion === ParamTipoParticipacionDoc.DE &&
          index > posicionActual
      )

    const participanteActualEsDe =
      participanteActual.tipoParticipacion === ParamTipoParticipacionDoc.DE

    if (participanteActualEsDe) {
      const revisionesPendientes = revisiones.filter(
        (rev) => rev.estado === EstadoRevision.PENDIENTE
      )

      if (revisionesPendientes.length - 1 > 0) return []

      const usuariosVia = participantes.filter(
        (part) => part.tipoParticipacion === ParamTipoParticipacionDoc.VIA
      )

      if (usuariosVia.length > 0) return [usuariosVia[0]]

      const usuariosPara = participantes.filter(
        (part) => part.tipoParticipacion === ParamTipoParticipacionDoc.PARA
      )
      if (usuariosPara.length > 0) return [usuariosPara[0]]
    }
    const siguienteParticipante = participantes[posicionActual + 1]
    switch (siguienteParticipante.tipoParticipacion) {
      case ParamTipoParticipacionDoc.VIA:
        return [participantes[posicionActual + 1]]
      case ParamTipoParticipacionDoc.PARA:
        return [participantes[posicionActual + 1]]
      case ParamTipoParticipacionDoc.PARA_ASOCIACION:
        return [participantes[posicionActual + 1]]
      default:
        return [participantes[posicionActual + 1]]
    }
  }

  private async obtenerParticipantesDocumento(
    idDocumento: string,
    cicloActual: number,
    usuarioAuditoria: string,
    idTipoParticipante: string,
    transaction?: EntityManager
  ) {
    const participantes: ParticipanteDoc[] =
      await this.documentoServicio.listarParticipantesActivosPorDocumento(
        idDocumento,
        cicloActual,
        transaction
      )

    const participantePropietario = participantes.find(
      (ud) => ud.tipoParticipacion === ParamTipoParticipacionDoc.PROPIETARIO
    )

    if (!participantePropietario) {
      throw new PreconditionFailedException(
        'El documento seleccionado no tiene un propietario ACTIVO'
      )
    }

    const participacionesAuditoria = participantes.filter((participante) => {
      return (
        participante.idUsuario === usuarioAuditoria &&
        participante.idCargo === idTipoParticipante
      )
    })

    if (participacionesAuditoria.length === 0) {
      throw new PreconditionFailedException(
        'El usuario actual no tiene participación sobre este documento'
      )
    }

    const propietarioCargo = participantePropietario.cargo
    const propietarioUsuarioCargoActivo =
      propietarioCargo?.usuarioCargo.length > 0
        ? propietarioCargo.usuarioCargo[0]
        : null

    if (!propietarioUsuarioCargoActivo) {
      throw new PreconditionFailedException(
        'El usuario propietario del documento no cuenta con una asignación de cargo ACTIVA'
      )
    }

    const participantePropietarioDatos: ParticipantePropietarioDocType = {
      ordenParticipacion: participantePropietario.ordenParticipacion,
      idUsuario: participantePropietario.idUsuario,
      idCargo: participantePropietario.idCargo,
      tipoAsignacionCargo: propietarioUsuarioCargoActivo.tipoAsignacion,
      estadoAsignacionCargo:
        propietarioUsuarioCargoActivo.estado as UsuarioCargoEstado,
      esMAE: propietarioCargo.tipo === ParamTipoCargo.MAE,
      nombreCargo: participantePropietario.cargo?.nombre,
      id: participantePropietario.id,
      nombrePersona: UtilService.armarNombreCompleto(
        participantePropietario.usuario.persona
      ),
      genero: participantePropietario.usuario.persona?.genero,
      fotoPerfil: participantePropietario.usuario.persona?.fotoPerfil,
      tipoParticipacion: participantePropietario.tipoParticipacion,
      idRegional:
        participantePropietario.cargo?.organismo?.organismoRegional
          ?.idRegional || null,
      idOrganismo: participantePropietario.cargo?.organismo?.id || null,
    }

    return {
      participantes,
      participantePropietario: participantePropietarioDatos,
      participacionesAuditoria,
    }
  }

  private async obtenerRevisionesDocumento(
    cicloActual: number,
    idDocumento: string,
    participanteAuditoria: {
      idUsuario: string
      idCargo: string | null
    },
    transaction?: EntityManager
  ) {
    const revisiones =
      await this.revisionDocServicio.listarRevisionesPorDocumento(
        idDocumento,
        cicloActual,
        transaction
      )

    const revisionesPendientes = revisiones?.some(
      (rev) => rev.estado === EstadoRevision.PENDIENTE
    )

    if (!revisionesPendientes) {
      throw new PreconditionFailedException(
        Messages.DOCUMENTO_NOT_REVISIONES_PENDIENTES
      )
    }

    const revisionesPendientesUsuarioAuditoria = revisiones.filter(
      (rev) =>
        rev.estado === EstadoRevision.PENDIENTE &&
        rev.participanteDoc.idUsuario === participanteAuditoria.idUsuario &&
        rev.participanteDoc.idCargo === participanteAuditoria.idCargo
    )

    if (revisionesPendientesUsuarioAuditoria.length === 0) {
      throw new PreconditionFailedException(
        'No tiene revisiones pendientes en este documento con su cargo.'
      )
    }

    return revisiones
  }
  // #endregion

  // #region REGISTRO PARTICIPANTES APROBACIONES
  /**
   * Creamos el registro de aprobación de los participantes del documento
   * @param participantePropietario {object} Participante propietario del documento
   * @param participantes {array} Lista de participantes
   * @param documento {object} Datos del documento
   * @param plantilla {object} Plantilla del documento
   * @param usuarioAuditoria {string} Usuario de auditoria
   * @param transaction {EntityManager} Transacción
   * @private
   */
  private async crearAprobacionesDocumento(
    participantePropietario: ParticipantesDocumentoType,
    participantes: ParticipantesDocumentoType[],
    documento: {
      datos: Array<{ id: string; clave: string; valor: DatoJSON }>
      idDocumento: string
    },
    plantilla: DatosPlantillaDocumentoDto,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    // #region Aprobación Documentos Adjuntos
    const compArchivoAdjuntoPlantilla = plantilla.componentes.find(
      (item) => item.componente.etiqueta === EtiquetaComponente.archivoAdjunto
    )

    if (compArchivoAdjuntoPlantilla) {
      await this.crearAprobacionDocumentosAdjuntos(
        participantePropietario,
        participantes,
        documento,
        plantilla,
        usuarioAuditoria,
        transaction
      )
    }

    // #region Aprobación Documento Principal
    const participantesQueDebenFirmar = participantes.filter(
      (item) =>
        item.tipoParticipacion === ParamTipoParticipacionDoc.DE ||
        item.tipoParticipacion === ParamTipoParticipacionDoc.VIA ||
        item.tipoParticipacion === ParamTipoParticipacionDoc.PARA
    )

    if (participantesQueDebenFirmar.length > 0) {
      await this.aprobacionFirmaServicio.crearAprobacionesFirma(
        participantesQueDebenFirmar.map((item) => item.id),
        plantilla.validezLegal,
        documento.idDocumento,
        usuarioAuditoria,
        transaction
      )
    }
  }

  /**
   * Creamos el registro de aprobación de los documentos adjuntos del documento principal
   * @param participantePropietario {object} Participante propietario del documento
   * @param participantes {array} Lista de participantes
   * @param documento {object} Datos del documento
   * @param plantilla {object} Plantilla del documento
   * @param usuarioAuditoria {string} Usuario de auditoria
   * @param transaction
   * @private
   */
  private async crearAprobacionDocumentosAdjuntos(
    participantePropietario: ParticipantesDocumentoType,
    participantes: ParticipantesDocumentoType[],
    documento: {
      datos: Array<{ id: string; clave: string; valor: DatoJSON }>
      idDocumento: string
    },
    plantilla: DatosPlantillaDocumentoDto,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const compArchivoAdjuntoPlantilla = plantilla.componentes.find(
      (item) => item.componente.etiqueta === EtiquetaComponente.archivoAdjunto
    )

    const compArchivoAdjunto = documento.datos.find(
      (item) =>
        item.clave ===
        `${EtiquetaComponente.archivoAdjunto}_${compArchivoAdjuntoPlantilla?.posicion}`
    )

    if (!compArchivoAdjunto) {
      return
    }
    const valorCompArchivoAdjunto: ValorArchivoAdjunto = compArchivoAdjunto
      .valor.valor as ValorArchivoAdjunto

    if (valorCompArchivoAdjunto.archivos.length > 0) {
      const idsArchivosAdjuntos =
        await this.documentoServicio.guardarArchivosAdjuntos(
          valorCompArchivoAdjunto.archivos,
          documento.idDocumento,
          usuarioAuditoria,
          transaction
        )

      const participantePropietarioQueDebeFirmar = participantes.find(
        (item) =>
          item.tipoParticipacion === ParamTipoParticipacionDoc.DE &&
          item.idUsuario === participantePropietario.idUsuario &&
          item.idCargo === participantePropietario.idCargo
      )

      if (!participantePropietarioQueDebeFirmar) {
        throw new PreconditionFailedException(
          'No se encontró al participante propietario que debe firmar los archivos adjuntos.'
        )
      }

      await this.aprobacionFirmaServicio.crearAprobacionesFirmaArchivosAdjuntos(
        participantePropietarioQueDebeFirmar.id,
        plantilla.validezLegal,
        idsArchivosAdjuntos,
        usuarioAuditoria,
        transaction
      )
    }
  }

  /**
   * Enviamos el documento a la bandeja del usuario con la hoja de ruta sin pasar el flujo de aprobación debido a que ya paso por el mismo
   * @param documento {object} Datos del documento
   * @param participante {object} Participante auditoria que está realizando la acción
   * @param usuarioAuditoria {string} Usuario de auditoria
   * @param transaction
   */
  async enviarDocumentoAsociacionRechazado(
    documento: {
      estado: EstadoDocumento
      idDocumento: string
      idHojaRuta: string
      cicloActual: number
      idRevisionDoc?: string
    },
    participante: {
      idTipo: string
      tipo: ParamTipoParticipanteHR
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    if (!documento.idRevisionDoc) {
      throw new PreconditionFailedException(
        'No se pudo encontrar la revisión del documento.'
      )
    }

    if (documento.estado !== EstadoDocumento.ASOCIACION_RECHAZADA) {
      return
    }

    await this.documentoServicio.actualizarEstado(
      documento.idDocumento,
      EstadoDocumento.PENDIENTE_ASOCIACION,
      usuarioAuditoria,
      transaction
    )

    await this.hojaRutaServicio.actualizarAsociacionDocumento(
      {
        estado: EstadoHojaRutaDocumento.PENDIENTE,
      },
      documento.idHojaRuta,
      documento.idDocumento,
      usuarioAuditoria,
      transaction
    )

    const { participantes, participantePropietario } =
      await this.obtenerParticipantesDocumento(
        documento.idDocumento,
        documento.cicloActual,
        usuarioAuditoria,
        participante.idTipo,
        transaction
      )

    if (!participantePropietario.idCargo) {
      throw new PreconditionFailedException(
        'No se pudo encontrar el cargo del propietario del documento.'
      )
    }

    // CREAMOS LA REVISIÓN (ENVÍO) DEL PROPIETARIO
    const datosRevision = {
      ordenParticipacion: participantePropietario.ordenParticipacion,
      nroCiclo: documento.cicloActual,
      idParticipanteDoc: participantePropietario.id,
      idRevisionDoc: documento.idRevisionDoc,
      idDocumento: documento.idDocumento,
    }

    const revisionPropietario = await this.revisionDocServicio.crearRevision(
      datosRevision,
      usuarioAuditoria,
      transaction
    )

    await this.revisionDocServicio.marcarVistoBueno(
      revisionPropietario.idRevision,
      usuarioAuditoria,
      transaction
    )

    await this.actualizarBandejaParticipanteDoc(
      {
        idHojaRuta: documento.idHojaRuta,
        id: documento.idDocumento,
      },
      {
        idTipo: participantePropietario.idCargo,
        tipo: ParamTipoParticipanteHR.CARGO,
        idUsuario: participantePropietario.idUsuario,
        esInterino:
          participantePropietario.tipoAsignacionCargo ===
          ParamTipoAsignacionCargo.INTERINO,
      },
      {
        documentosEnRevision: [documento.idDocumento],
        pendientes: [],
        ultimaTareaCompletada:
          TareasCompletadasEnum.DOCUMENTO_ENVIADO_PARA_ASOCIACION,
      },
      false,
      false,
      usuarioAuditoria,
      transaction
    )

    // SIGUIENTE PARTICIPANTE PARA ASOCIACIÓN
    const participanteAsociacion = participantes.find(
      (part) =>
        part.tipoParticipacion === ParamTipoParticipacionDoc.PARA_ASOCIACION
    )

    if (participanteAsociacion) {
      await this.crearRevisionParticipantes(
        {
          idRevisionDoc: documento.idRevisionDoc,
          idDocumento: documento.idDocumento,
          idHojaRuta: documento.idHojaRuta,
          cicloActual: documento.cicloActual,
        },
        [participanteAsociacion],
        participantePropietario,
        true,
        usuarioAuditoria,
        transaction
      )
    }
  }

  private async actualizarBandejaParticipanteDoc(
    documento: {
      idHojaRuta: string
      id: string
    },
    participanteHojaRuta: {
      idTipo: string
      tipo: ParamTipoParticipanteHR
      idUsuario: string
      esInterino?: boolean | null
    },
    tareas: TareasHojaRutaType,
    sinTareasSiEstaConParticipante: boolean,
    derivacionAutomaticaConfigurada: boolean,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const hojaRutaEstaConParticipante: boolean =
      await this.verificarSiHojaRutaEstaConParticipante(
        documento.idHojaRuta,
        usuarioAuditoria,
        participanteHojaRuta.idTipo,
        transaction
      )

    if (sinTareasSiEstaConParticipante && hojaRutaEstaConParticipante) {
      tareas.pendientes = []
    }

    // CAMBIAR EN LA BANDEJA
    await this.participanteHojaRutaServicio.actualizarCrearBandejaParticipanteHRDocumento(
      {
        bandeja: hojaRutaEstaConParticipante
          ? derivacionAutomaticaConfigurada
            ? ParamBandeja.HOJAS_RUTA_ATENDIDAS
            : ParamBandeja.HOJAS_RUTA_PENDIENTES
          : ParamBandeja.HOJAS_RUTA_ATENDIDAS,
        estaConmigo: hojaRutaEstaConParticipante,
        tareasHR: tareas,
        idDocumentoTareaCompletado: documento.id,
        participeEnHR: hojaRutaEstaConParticipante,
        documentosEnLosQueParticipe: [documento.id],
        derivacionAutomaticaConfigurada,
      },
      {
        idHojaRuta: documento.idHojaRuta,
        idUsuario: participanteHojaRuta.idUsuario,
        idTipoParticipante: participanteHojaRuta.idTipo,
        tipoParticipante: participanteHojaRuta.tipo,
        participanteInterino: participanteHojaRuta.esInterino,
      },
      usuarioAuditoria,
      transaction
    )
  }
}
