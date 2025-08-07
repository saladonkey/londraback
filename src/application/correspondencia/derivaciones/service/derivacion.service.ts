import {
  Inject,
  Injectable,
  NotFoundException,
  PreconditionFailedException,
} from '@nestjs/common'
import { BaseService } from '../../../../common/base'
import { CrearDerivacionInicialDto, DerivacionesHojaRutaDto } from '../dto'
import { DerivacionRepository } from '../repository'
import { EntityManager } from 'typeorm'
import { EstadoDerivacion } from '../constant'
import { TipoDerivacion } from '../dto/derivar-hoja-ruta.dto'
import {
  EstadoHojaRuta,
  OrigenHojaRuta,
  RealizarAccionComo,
} from '../../hojas-ruta/constant'
import { ParticipanteAuditoria } from '../../../../common/dto/abstract-controller.dto'
import {
  HojaRutaService,
  ParticipanteHojaRutaService,
} from '../../hojas-ruta/service'
import dayjs from 'dayjs'
import {
  ParamPrioridadDerivacion,
  ParamSolicitante,
  ParamTipoParticipanteHR,
} from '../../../../common/constants/parametro.enum'
import { Derivacion } from '../entity'
import { Messages } from '../../../../common/constants/response-messages'
import { ProveidosFijos } from '../../../../common/constants'
import { OrigenCite } from '../../gestor-cites/constant'
import { GestorCiteService } from '../../gestor-cites/service'
import { DocumentoService } from '../../documentos/service'
import { EstadoDocumento } from '../../documentos/constant'
import {
  DatosOrigenHojaRutaJSON,
  DatosSolicitanteJSON,
  ItemTareasHojaRutaType,
  TareasHojaRutaEnum,
} from '../../hojas-ruta/types'
import { DerivacionAutomaticaService } from '../../../componentes/derivacion-automatica/derivacion-automatica.service'
import { SolicitudExternaSalienteService } from '../../documentos/service/solicitud-extern-saliente.service'

@Injectable()
export class DerivacionService extends BaseService {
  constructor(
    @Inject(DerivacionRepository)
    private derivacionRepositorio: DerivacionRepository,
    private hojaRutaServicio: HojaRutaService,
    private participanteHojaRutaServicio: ParticipanteHojaRutaService,
    private gestorCiteServicio: GestorCiteService,
    private documentoServicio: DocumentoService,
    private derivacionAutomaticaServicio: DerivacionAutomaticaService,
    private solicitudExternaSalienteServicio: SolicitudExternaSalienteService
  ) {
    super()
  }

  async crearDerivacionInicial(
    datos: CrearDerivacionInicialDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    return await this.derivacionRepositorio.crear(
      {
        proveido: datos.proveido,
        tiempoEstimadoAtencion: datos.tiempoEstimadoAtencion,
        idHojaRuta: datos.idHojaRuta,
        prioridad: null,
        idDocumentoPrincipal: datos.idDocumentoPrincipal,
        tipoParticipante: datos.tipoParticipante,
        idTipoParticipante: datos.idTipoParticipante,
        estado: EstadoDerivacion.PENDIENTE,
        rutaPadre: datos.rutaPadre,
        idUsuarioAtencion: usuarioAuditoria,
        participanteInterino: datos.participanteInterino,
      },
      usuarioAuditoria,
      transaction
    )
  }

  async derivarHojaRuta(
    derivacionesDto: DerivacionesHojaRutaDto[],
    idHojaRuta: string,
    participante: ParticipanteAuditoria,
    realizarAccionComo: RealizarAccionComo | undefined,
    origen: OrigenCite,
    usuarioAuditoria: string,
    transaction: EntityManager
  ): Promise<{
    hojasRutaDerivadas: Array<{
      idHojaRuta: string
      tipoDerivacion: TipoDerivacion
    }>
  }> {
    const { participanteSeleccionado } = this.obtenerParticipanteAuditoria(
      'para derivar la hoja de ruta',
      participante,
      realizarAccionComo
    )

    const { hojaRuta, participanteAuditoria } =
      await this.hojaRutaServicio.verificarParticipanteEnHojaRuta(
        idHojaRuta,
        participante,
        realizarAccionComo,
        usuarioAuditoria,
        transaction
      )

    if (!participanteAuditoria || !participanteAuditoria.estaConmigo) {
      throw new PreconditionFailedException(
        'No puede derivar la hoja de ruta debido a que ya no se encuentra en su bandeja.'
      )
    }

    if (!hojaRuta) {
      throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_FOUND)
    }

    const { derivacionOriginal, derivacionesVerificadas, esGestorSalida } =
      await this.derivacionAutomaticaServicio.verificarDerivacion(
        derivacionesDto,
        { estado: hojaRuta.estado as EstadoHojaRuta },
        usuarioAuditoria,
        {
          idTipo: participanteSeleccionado.idTipo,
          tipo: participanteSeleccionado.tipo,
        },
        usuarioAuditoria,
        transaction
      )

    const derivacionPadre =
      await this.derivacionRepositorio.obtenerDerivacionHojaRuta(
        idHojaRuta,
        'DESC',
        transaction
      )

    if (!derivacionPadre) {
      throw new Error('La hoja de ruta no cuenta con una derivación inicial')
    }

    const derivacionesCopia = derivacionesVerificadas.filter(
      (derivacion) => derivacion.tipoDerivacion === TipoDerivacion.COPIA
    )

    const hojasRutaDerivadas: Array<{
      idHojaRuta: string
      tipoDerivacion: TipoDerivacion
    }> = []

    if (derivacionesCopia.length > 0) {
      // Puede que el participante no pertenezca a una regional (solicitudes del ciudadano)
      // asi que no se le permite la derivación de copias
      if (!participanteSeleccionado.regional) {
        throw new PreconditionFailedException(
          'Debe pertenecer a una regional para derivar copias'
        )
      }
      const { idsHojaRutaCopia } = await this.derivarHojaRutaCopia(
        derivacionesCopia,
        {
          tipo: participanteSeleccionado.tipo,
          idTipo: participanteSeleccionado.idTipo,
          idRegional: participanteSeleccionado.regional,
          idOrganismo: participanteSeleccionado.organismo || null,
          idUsuario: hojaRuta.idUsuarioOrigen,
          esInterino: participanteSeleccionado.esInterino,
        },
        {
          asunto: hojaRuta.asunto,
          solicitante: hojaRuta.solicitante,
          datosSolicitante: hojaRuta.datosSolicitante,
          datosOrigen: hojaRuta.datosOrigen,
          idVentanillaOrigen: hojaRuta.idVentanillaOrigen,
        },
        derivacionPadre,
        origen,
        usuarioAuditoria,
        transaction
      )
      idsHojaRutaCopia.forEach((id) =>
        hojasRutaDerivadas.push({
          idHojaRuta: id,
          tipoDerivacion: TipoDerivacion.COPIA,
        })
      )
    }

    // derivar la hoja de ruta original
    if (derivacionOriginal) {
      const derivacionPrincipal = derivacionOriginal

      if (
        hojaRuta.estado === EstadoHojaRuta.CREADO ||
        hojaRuta.estado === EstadoHojaRuta.NUEVO
      ) {
        await this.hojaRutaServicio.actualizarHojaRuta(
          idHojaRuta,
          {
            estado: EstadoHojaRuta.EN_PROCESO,
            fechaSolicitud: dayjs().toDate(),
          },
          usuarioAuditoria,
          transaction
        )
      }
      await this.derivacionRepositorio.actualizar(
        derivacionPadre.id,
        {
          estado: EstadoDerivacion.COMPLETADO,
          fechaAtencion: dayjs().toDate(),
          idUsuarioAtencion: usuarioAuditoria,
        },
        usuarioAuditoria,
        transaction
      )

      await this.derivacionRepositorio.crear(
        {
          proveido: derivacionPrincipal.proveido,
          tiempoEstimadoAtencion: derivacionPrincipal.plazoAtencion,
          prioridad: derivacionPrincipal.prioridad,
          idHojaRuta: idHojaRuta,
          idDocumentoPrincipal:
            derivacionPrincipal.idDocumentoPrincipal ||
            derivacionPadre.idDocumentoPrincipal,
          tipoParticipante: derivacionPrincipal.destinatario.tipo,
          idTipoParticipante: derivacionPrincipal.destinatario.idTipo,
          participanteInterino: derivacionPrincipal.destinatario.cargoInterino,
          estado: EstadoDerivacion.PENDIENTE,
          idUsuarioAtencion: derivacionPrincipal.idUsuarioAtencion,
          rutaPadre: derivacionPadre,
        },
        usuarioAuditoria,
        transaction
      )

      await this.participanteHojaRutaServicio.actualizarCrearParticipanteHojaRutaDerivacion(
        idHojaRuta,
        hojaRuta.origen !== OrigenHojaRuta.INTERNO,
        participanteAuditoria.idUsuario || '0',
        {
          estaConmigo: true,
          participante: {
            ...derivacionPrincipal.destinatario,
            nombrePersona: derivacionPrincipal.destinatario.nombre,
            fechaAsignacion: dayjs().toDate(),
            proveido: derivacionPrincipal.proveido,
          },
          fechaDerivacion: dayjs().toDate(),
          prioridad: derivacionPrincipal.prioridad,
          proveido: derivacionPrincipal.proveido,
          tiempoAtencion: derivacionPrincipal.plazoAtencion,
        },
        usuarioAuditoria,
        transaction
      )

      // VERIFICAMOS SI LA DERIVACIÓN ES A UN GESTOR DE SALIDA PARA MARCAR SUS PENDIENTES
      if (
        derivacionPrincipal.destinatario.tipo ===
          ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA &&
        esGestorSalida
      ) {
        await this.solicitudExternaSalienteServicio.actualizarPendientesGestor(
          idHojaRuta,
          derivacionOriginal.destinatario.idTipo,
          true,
          transaction
        )
      }

      if (
        participanteSeleccionado.tipo ===
        ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA
      ) {
        await this.solicitudExternaSalienteServicio.actualizarPendientesGestor(
          idHojaRuta,
          derivacionOriginal.destinatario.idTipo,
          false,
          transaction
        )
      }

      hojasRutaDerivadas.push({
        idHojaRuta,
        tipoDerivacion: TipoDerivacion.ORIGINAL,
      })
    }

    return { hojasRutaDerivadas }
  }

  async obtenerUltimaDerivacion(
    idHojaRuta: string,
    transaction?: EntityManager
  ) {
    return await this.derivacionRepositorio.obtenerDerivacionHojaRuta(
      idHojaRuta,
      'DESC',
      transaction
    )
  }

  async obtenerDerivacionInicial(
    idHojaRuta: string,
    transaction?: EntityManager
  ) {
    return await this.derivacionRepositorio.obtenerDerivacionHojaRuta(
      idHojaRuta,
      'ASC',
      transaction
    )
  }

  async listarDerivacionesPorHojaRuta(
    derivacionInicial: Derivacion,
    filtros: {
      tiposParticipantes?: ParamTipoParticipanteHR[]
    },
    transaction?: EntityManager
  ) {
    return await this.derivacionRepositorio.listarDerivacionesPorHojaRuta(
      derivacionInicial,
      filtros,
      transaction
    )
  }

  async listarDerivacionesAnterioresHojaRuta(
    derivacionInicial: Derivacion,
    transaction?: EntityManager
  ) {
    return await this.derivacionRepositorio.listarDerivacionesAnteriores(
      derivacionInicial,
      transaction
    )
  }

  async obtenerDerivacionUsuarioHojaRuta(
    idHojaRuta: string,
    idTipoParticipante: string,
    tipoParticipante: ParamTipoParticipanteHR,
    estado?: EstadoDerivacion,
    transaction?: EntityManager
  ) {
    return await this.derivacionRepositorio.derivacionUsuarioHojaRuta(
      idHojaRuta,
      idTipoParticipante,
      tipoParticipante,
      estado,
      transaction
    )
  }

  async listarDerivacionesPorIdHojaRuta(
    idHojaRuta: string,
    filtros: {
      tiposParticipantes?: ParamTipoParticipanteHR[]
    },
    transaction?: EntityManager
  ) {
    return await this.derivacionRepositorio.listarDerivacionesPorIdHojaRuta(
      idHojaRuta,
      filtros,
      transaction
    )
  }

  async obtenerPenultimaDerivacion(
    idHojaRuta: string,
    transaction?: EntityManager
  ) {
    return await this.derivacionRepositorio.obtenerPenultimaDerivacion(
      idHojaRuta,
      transaction
    )
  }

  async actualizarDerivacion(
    idDerivacion: string,
    datos: {
      estado: EstadoDerivacion
      fechaAtencion: Date | null
      idUsuarioAtencion: string
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    return await this.derivacionRepositorio.actualizar(
      idDerivacion,
      datos,
      usuarioAuditoria,
      transaction
    )
  }

  /**
   * Se transfiere una hoja de ruta a otro usuario como una derivación
   * @param idHojaRuta id de la hoja de ruta que se va a transferir
   * @param idUsuarioPropietario id del usuario que transfiere la hoja de ruta
   * @param usuarioDestino datos del usuario al que se le va a transferir la hoja de ruta
   * @param usarUltimoProveido Indica si debemos copiar el proveido de la última derivación
   * @param usuarioAuditoria
   * @param transaction
   */
  async transferirHojaRuta(
    idHojaRuta: string,
    idUsuarioPropietario: string,
    usuarioDestino: {
      idTipo: string
      tipo: ParamTipoParticipanteHR
      idUsuario: string
      nombreUsuario: string
      nombreTipo: string // 'VENTANILLA' | 'USUARIO' | 'ENTIDAD' | 'Nombre del cargo'
      esCargoInterino: boolean
    },
    usarUltimoProveido: boolean,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const hojaRuta = await this.hojaRutaServicio.buscarHojaRutaPorId(
      idHojaRuta,
      transaction
    )

    if (!hojaRuta) {
      throw new NotFoundException(Messages.HOJA_RUTA_NOT_FOUND)
    }

    if (
      hojaRuta.estado !== EstadoHojaRuta.EN_PROCESO &&
      hojaRuta.estado !== EstadoHojaRuta.CREADO &&
      hojaRuta.estado !== EstadoHojaRuta.NUEVO
    ) {
      throw new PreconditionFailedException(Messages.HOJA_RUTA_NOT_TRANSFERIBLE)
    }

    const ultimaDerivacion = await this.obtenerUltimaDerivacion(
      idHojaRuta,
      transaction
    )

    if (!ultimaDerivacion) {
      throw new PreconditionFailedException(
        'No se pudo encontrar la derivación del ultimo participante.'
      )
    }

    await this.derivacionRepositorio.actualizar(
      ultimaDerivacion.id,
      {
        estado: EstadoDerivacion.COMPLETADO,
        fechaAtencion: dayjs().toDate(),
        idUsuarioAtencion: idUsuarioPropietario,
      },
      usuarioAuditoria,
      transaction
    )

    // BUSCAMOS LOS DOCUMENTOS NUEVOS PARA ASIGNAR AL NUEVO PROPIETARIO
    const documentosBorrador = hojaRuta.hojaRutaDocList.filter(
      (doc) =>
        (doc.documento.estado === EstadoDocumento.OBSERVADO ||
          doc.documento.estado === EstadoDocumento.ASOCIACION_RECHAZADA ||
          doc.documento.estado === EstadoDocumento.BORRADOR) &&
        doc.documento.idUsuarioPropietario === idUsuarioPropietario
    )

    for (const doc of documentosBorrador) {
      await this.documentoServicio.modificarPropietarioDocumento(
        doc.idDocumento,
        {
          idUsuario: usuarioDestino.idUsuario,
          idCargo: usuarioDestino.idTipo,
          participanteInterino: usuarioDestino.esCargoInterino,
        },
        idUsuarioPropietario,
        usuarioAuditoria,
        transaction
      )
    }

    await this.derivacionRepositorio.crear(
      {
        proveido: usarUltimoProveido
          ? ultimaDerivacion.proveido
          : ProveidosFijos.TRANSFERENCIA_HOJA_RUTA,
        tiempoEstimadoAtencion: ultimaDerivacion.tiempoEstimadoAtencion,
        prioridad: ultimaDerivacion.prioridad,
        idHojaRuta: idHojaRuta,
        idDocumentoPrincipal: ultimaDerivacion.idDocumentoPrincipal,
        tipoParticipante: usuarioDestino.tipo,
        idTipoParticipante: usuarioDestino.idTipo,
        participanteInterino: usuarioDestino.esCargoInterino,
        idUsuarioAtencion: usuarioDestino.idUsuario,
        estado: EstadoDerivacion.PENDIENTE,
        rutaPadre: ultimaDerivacion,
      },
      usuarioAuditoria,
      transaction
    )

    const idsDocumentos = Array.from(
      new Set([...documentosBorrador.map((doc) => doc.idDocumento)])
    )

    const tareasPendientes: ItemTareasHojaRutaType[] = idsDocumentos.map(
      (idDocumento) => ({
        idDocumento,
        tarea: TareasHojaRutaEnum.REVISAR_DOCUMENTO_OBSERVADO_POR_SISTEMA,
      })
    )

    const proveidoTransferencia = usarUltimoProveido
      ? ultimaDerivacion.proveido
      : ProveidosFijos.TRANSFERENCIA_HOJA_RUTA

    await this.participanteHojaRutaServicio.actualizarCrearParticipanteHojaRutaDerivacion(
      idHojaRuta,
      hojaRuta.origen !== OrigenHojaRuta.INTERNO,
      idUsuarioPropietario,
      {
        estaConmigo: true,
        participante: {
          idTipo: usuarioDestino.idTipo,
          tipo: usuarioDestino.tipo,
          idUsuario: usuarioDestino.idUsuario,
          titulo: usuarioDestino.nombreTipo,
          nombrePersona: usuarioDestino.nombreUsuario,
          cargoInterino: usuarioDestino.esCargoInterino,
          fechaAsignacion: dayjs().toDate(),
          proveido: proveidoTransferencia,
        },
        proveido: proveidoTransferencia,
        prioridad: null,
        tiempoAtencion: null,
        fechaDerivacion: dayjs().toDate(),
        tareasPendientes: tareasPendientes,
      },
      usuarioAuditoria,
      transaction
    )
  }

  // #region DASHBOARD
  async obtenerTotalDerivacionesPorUsuario(
    idUsuario: string,
    idTipoParticipante: string
  ) {
    return await this.derivacionRepositorio.obtenerTotalDerivacionesPorUsuario(
      idUsuario,
      idTipoParticipante
    )
  }

  async obtenerTotalHojasRutaDerivadasAParticipante(
    idTipoParticipante: string,
    tipoParticipante: ParamTipoParticipanteHR,
    origen: OrigenHojaRuta[]
  ) {
    return await this.derivacionRepositorio.obtenerTotalHojasRutaDerivadasAParticipante(
      idTipoParticipante,
      tipoParticipante,
      origen
    )
  }
  // #endregion DASHBOARD

  /**
   * ACTUALIZAMOS LA BANDEJA DEL USUARIO AL QUE SE DERIVA LA HOJA DE RUTA Y DEL QUE ESTA DERIVANDO LA HOJA DE RUTA
   * (FLUJO USADO PARA DOCUMENTOS MASIVOS)
   * @param hojaRuta datos de la hoja de ruta
   * @param idDocumentoPrincipal
   * @param participanteDestino
   * @param participanteAuditoria
   * @param usuarioAuditoria
   * @param transaction
   */
  async actualizarBandejaDerivacion(
    hojaRuta: {
      id: string
      estado: EstadoHojaRuta
      origen: OrigenHojaRuta
    },
    idDocumentoPrincipal: string,
    participanteDestino: {
      tipo: ParamTipoParticipanteHR
      idTipo: string
      esInterino?: boolean | null
      idUsuario: string
      nombre: string
      nombreTipoParticipante: string
    },
    participanteAuditoria: {
      idUsuario: string
      proveido?: string
      plazoAtencion?: Date
      prioridad?: ParamPrioridadDerivacion
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const derivacionPadre =
      await this.derivacionRepositorio.obtenerDerivacionHojaRuta(
        hojaRuta.id,
        'DESC',
        transaction
      )

    if (!derivacionPadre) {
      throw new Error('La hoja de ruta no cuenta con una derivación inicial')
    }

    if (
      hojaRuta.estado === EstadoHojaRuta.CREADO ||
      hojaRuta.estado === EstadoHojaRuta.NUEVO
    ) {
      await this.hojaRutaServicio.actualizarHojaRuta(
        hojaRuta.id,
        {
          estado: EstadoHojaRuta.EN_PROCESO,
          fechaSolicitud: dayjs().toDate(),
        },
        usuarioAuditoria,
        transaction
      )
    }

    await this.derivacionRepositorio.actualizar(
      derivacionPadre.id,
      {
        estado: EstadoDerivacion.COMPLETADO,
        fechaAtencion: dayjs().toDate(),
        idUsuarioAtencion: usuarioAuditoria,
      },
      usuarioAuditoria,
      transaction
    )

    await this.derivacionRepositorio.crear(
      {
        proveido: participanteAuditoria.proveido ?? '-',
        tiempoEstimadoAtencion: participanteAuditoria.plazoAtencion ?? null,
        prioridad: participanteAuditoria.prioridad ?? null,
        idHojaRuta: hojaRuta.id,
        idDocumentoPrincipal: idDocumentoPrincipal,
        tipoParticipante: participanteDestino.tipo,
        idTipoParticipante: participanteDestino.idTipo,
        participanteInterino: participanteDestino.esInterino,
        estado: EstadoDerivacion.PENDIENTE,
        idUsuarioAtencion: participanteDestino.idUsuario,
        rutaPadre: derivacionPadre,
      },
      usuarioAuditoria,
      transaction
    )

    const participanteConHojaRuta = {
      idTipo: participanteDestino.idTipo,
      idUsuario: participanteDestino.idUsuario,
      nombrePersona: participanteDestino.nombre,
      tipo: participanteDestino.tipo,
      titulo: participanteDestino.nombreTipoParticipante,
      cargoInterino: false,
      fechaAsignacion: dayjs().toDate(),
      proveido: participanteAuditoria.proveido ?? '-',
    }

    await this.participanteHojaRutaServicio.actualizarCrearParticipanteHojaRutaDerivacion(
      hojaRuta.id,
      hojaRuta.origen !== OrigenHojaRuta.INTERNO,
      participanteAuditoria.idUsuario,
      {
        estaConmigo: true,
        participante: participanteConHojaRuta,
        proveido: participanteAuditoria.proveido ?? '-',
        fechaDerivacion: dayjs().toDate(),
        tiempoAtencion: participanteAuditoria.plazoAtencion ?? null,
        prioridad: participanteAuditoria.prioridad ?? null,
      },
      usuarioAuditoria,
      transaction
    )

    // ACTUALIZAMOS AL PARTICIPANTE QUE TIENE LA HOJA DE RUTA
    await this.hojaRutaServicio.actualizarHojaRuta(
      hojaRuta.id,
      {
        estaCon: participanteConHojaRuta,
      },
      usuarioAuditoria,
      transaction
    )
  }

  private async derivarHojaRutaCopia(
    derivacionesDto: DerivacionesHojaRutaDto[],
    participante: {
      tipo: ParamTipoParticipanteHR
      idTipo: string
      idRegional: string
      idOrganismo: string | null
      idUsuario: string
      esInterino?: boolean | null
    },
    hojaRutaPrincipal: {
      solicitante: ParamSolicitante
      asunto: string | undefined
      datosSolicitante: DatosSolicitanteJSON
      datosOrigen: DatosOrigenHojaRutaJSON
      idVentanillaOrigen: string | null
    },
    derivacionPadre: Derivacion,
    origen: OrigenCite,
    usuarioAuditoria: string,
    transaction: EntityManager
  ): Promise<{ idsHojaRutaCopia: string[] }> {
    const idsHojaRutaCopia: string[] = []
    for (const derivacion of derivacionesDto) {
      if (
        !derivacion.idDocumentoPrincipal &&
        !derivacionPadre.idDocumentoPrincipal
      ) {
        throw new PreconditionFailedException(
          'No se puedo encontrar el documento principal para la copia de la hoja de ruta.'
        )
      }
      const idDocumentoPrincipal =
        derivacion.idDocumentoPrincipal || derivacionPadre.idDocumentoPrincipal

      const nuevaHojaRuta = await this.hojaRutaServicio.crearHojaRuta(
        {
          asunto: hojaRutaPrincipal.asunto || '',
          idDocumento: null,
          solicitante: hojaRutaPrincipal.solicitante,
          idOrganismo: participante.idOrganismo,
          origenHojaRuta: hojaRutaPrincipal.datosOrigen.origen,
          idHojaRutaPadre: derivacionPadre.idHojaRuta,
          estaConParticipante: {
            ...derivacion.destinatario,
            nombrePersona: derivacion.destinatario.nombre,
            fechaAsignacion: dayjs().toDate(),
            proveido: derivacion.proveido,
          },
          datosSolicitante: hojaRutaPrincipal.datosSolicitante,
          datosOrigen: hojaRutaPrincipal.datosOrigen,
          idVentanillaOrigen: hojaRutaPrincipal.idVentanillaOrigen,
        },
        {
          tipo: participante.tipo,
          idTipo: participante.idTipo,
          idUsuario: participante.idUsuario,
          esInterino: participante.esInterino,
        },
        undefined,
        usuarioAuditoria,
        transaction
      )
      idsHojaRutaCopia.push(nuevaHojaRuta.id)

      await this.crearDerivacionInicial(
        {
          proveido: '-',
          tiempoEstimadoAtencion: null,
          idHojaRuta: nuevaHojaRuta.id,
          idDocumentoPrincipal: idDocumentoPrincipal,
          tipoParticipante: participante.tipo,
          idTipoParticipante: participante.idTipo,
          participanteInterino: participante.esInterino,
          rutaPadre: derivacionPadre,
        },
        usuarioAuditoria,
        transaction
      )

      const derivacionInicial =
        await this.derivacionRepositorio.obtenerDerivacionHojaRuta(
          nuevaHojaRuta.id,
          'DESC',
          transaction
        )

      if (!derivacionInicial)
        throw new Error('La hoja de ruta no cuenta con una derivación inicial')

      await this.derivacionRepositorio.actualizar(
        derivacionInicial.id,
        {
          estado: EstadoDerivacion.COMPLETADO,
          fechaAtencion: dayjs().toDate(),
          idUsuarioAtencion: usuarioAuditoria,
        },
        usuarioAuditoria,
        transaction
      )

      const { idCite } = await this.gestorCiteServicio.generarCiteHojaRuta(
        nuevaHojaRuta.id,
        {
          idRegional: participante.idRegional,
          origen: origen,
          copia: true,
        },
        usuarioAuditoria,
        transaction
      )

      await this.hojaRutaServicio.actualizarHojaRuta(
        nuevaHojaRuta.id,
        {
          estado: EstadoHojaRuta.EN_PROCESO,
          fechaSolicitud: dayjs().toDate(),
          idCite: idCite.id,
        },
        usuarioAuditoria,
        transaction
      )

      await this.derivacionRepositorio.crear(
        {
          proveido: derivacion.proveido,
          tiempoEstimadoAtencion: derivacion.plazoAtencion,
          prioridad: derivacion.prioridad,
          idHojaRuta: nuevaHojaRuta.id,
          idDocumentoPrincipal: idDocumentoPrincipal,
          tipoParticipante: derivacion.destinatario.tipo,
          idTipoParticipante: derivacion.destinatario.idTipo,
          participanteInterino: derivacion.destinatario.cargoInterino,
          estado: EstadoDerivacion.PENDIENTE,
          idUsuarioAtencion:
            derivacion.destinatario.tipo === ParamTipoParticipanteHR.CARGO
              ? derivacion.destinatario.idUsuario
              : null,
          rutaPadre: derivacionInicial,
        },
        usuarioAuditoria,
        transaction
      )

      await this.participanteHojaRutaServicio.actualizarCrearParticipanteHojaRutaDerivacion(
        nuevaHojaRuta.id,
        origen !== OrigenHojaRuta.INTERNO,
        usuarioAuditoria,
        {
          estaConmigo: true,
          participante: {
            ...derivacion.destinatario,
            nombrePersona: derivacion.destinatario.nombre,
            fechaAsignacion: dayjs().toDate(),
            proveido: derivacion.proveido,
          },
          proveido: derivacion.proveido,
          prioridad: derivacion.prioridad,
          fechaDerivacion: dayjs().toDate(),
          tiempoAtencion: derivacion.plazoAtencion,
        },
        usuarioAuditoria,
        transaction
      )
    }

    return { idsHojaRutaCopia }
  }

  async obtenerDerivacionParaDocumentoPrincipal(
    idDocumento: string,
    idTipoParticipante: string | undefined,
    tipoParticipante: ParamTipoParticipanteHR,
    cargos: string[],
    usuarioAtencion: string,
    transaction?: EntityManager
  ) {
    return await this.derivacionRepositorio.obtenerDerivacionParaDocumentoPrincipal(
      idDocumento,
      idTipoParticipante,
      tipoParticipante,
      cargos,
      usuarioAtencion,
      transaction
    )
  }
}
