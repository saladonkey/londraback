import { Injectable } from '@nestjs/common'
import { BaseService } from '../../../common/base'
import { ParticipanteAuditoria } from '../../../common/dto/abstract-controller.dto'
import { UsuarioInternoService } from '../../admin/usuarios-internos/service'
import { IdRolEnum } from '../../../core/authorization/rol.enum'
import {
  FiltroChartDashboardDto,
  RespuestaCardDto,
  RespuestaGraficosChartsDto,
} from '../dto'
import { VentanillaService } from '../../admin/ventanillas/service'
import { PlantillaService } from '../../admin/plantillas/service'
import { EstadoPlantilla } from '../../admin/plantillas/constant'
import {
  EstadoHojaRuta,
  OrigenHojaRuta,
} from '../../correspondencia/hojas-ruta/constant'
import { DocumentoService } from '../../correspondencia/documentos/service'
import { TipoParticipanteDto } from '../../correspondencia/bandeja-documentos/dto'
import { DerivacionService } from '../../correspondencia/derivaciones/service'

import dayjs from 'dayjs'
import 'dayjs/locale/es'
import { ConsultasHojaRutaService } from '../../correspondencia/hojas-ruta/service/consultas-hoja-ruta.service'
import { EstadoDocumento } from '../../correspondencia/documentos/constant'
import {
  ParamSolicitante,
  ParamTipoParticipanteHR,
} from '../../../common/constants/parametro.enum'
import {
  ID_PLANTILLA_DOCUMENTO_EXTERNO_DIGITAL,
  ID_PLANTILLA_DOCUMENTO_EXTERNO_PRESENCIAL,
} from '../../../common/constants'
import { SolicitudesExternasSalidaRepository } from '../../correspondencia/documentos/repository/solicitudes-externas-salida.repository'
import { SolicitudesExternasSalidaEstado } from '../../correspondencia/documentos/entity/solicitudes-externas-salida.entity'

@Injectable()
export class DashboardService extends BaseService {
  constructor(
    private usuarioInternoServicio: UsuarioInternoService,
    private ventanillaServicio: VentanillaService,
    private plantillaServicio: PlantillaService,
    private consultasHojaRutaServicio: ConsultasHojaRutaService,
    private documentoServicio: DocumentoService,
    private derivacionServicio: DerivacionService,
    private solicitudesSalientesRepositorio: SolicitudesExternasSalidaRepository
  ) {
    super()
  }

  async obtenerCardsDashboard(
    datos: TipoParticipanteDto,
    participante: ParticipanteAuditoria | undefined,
    rolAuditoria: string,
    usuarioAuditoria: string
  ) {
    if (rolAuditoria === IdRolEnum.ADMINISTRADOR_ENTIDAD) {
      return await this.obtenerCardsDashboardAdministradorEntidad()
    }

    if (!participante) return []

    const { idTipoParticipante } = this.obtenerParticipanteAuditoria(
      'para obtener los datos del participante',
      participante,
      datos.realizarAccionComo
    )

    if (rolAuditoria === IdRolEnum.VENTANILLA) {
      const idVentanilla = idTipoParticipante
      if (!idVentanilla) return []
      return await this.obtenerCardsDashboardVentanilla(
        idVentanilla,
        usuarioAuditoria
      )
    }

    if (rolAuditoria === IdRolEnum.GESTOR_CORRESPONDENCIA) {
      const idVentanilla = idTipoParticipante
      if (!idVentanilla) return []
      return await this.obtenerCardsDashboardGestorCorrespondencia(
        idVentanilla,
        usuarioAuditoria
      )
    }

    if (rolAuditoria === IdRolEnum.GESTOR_SALIDA) {
      const idGestorSalida = idTipoParticipante
      if (!idGestorSalida) return []
      return await this.obtenerCardsDashboardGestorSalida(idGestorSalida)
    }

    if (rolAuditoria === IdRolEnum.FUNCIONARIO) {
      return await this.obtenerCardsDashboardFuncionario(
        usuarioAuditoria,
        idTipoParticipante
      )
    }
  }

  async obtenerChartsDashboard(
    datos: FiltroChartDashboardDto,
    rolAuditoria: string,
    usuarioAuditoria: string
  ) {
    if (rolAuditoria === IdRolEnum.ADMINISTRADOR_ENTIDAD) {
      return await this.obtenerChartsDashboardAdministradorEntidad(
        usuarioAuditoria,
        datos.idRegional
      )
    }

    if (rolAuditoria === IdRolEnum.FUNCIONARIO) {
      return await this.obtenerChartsFuncionario(usuarioAuditoria)
    }

    if (rolAuditoria === IdRolEnum.VENTANILLA) {
      return await this.obtenerChartsVentanilla(usuarioAuditoria)
    }
  }

  // #region OBTENER CARDS DASHBOARD
  private async obtenerCardsDashboardAdministradorEntidad() {
    const cards: RespuestaCardDto[] = []

    // USUARIOS
    const usuarios =
      await this.usuarioInternoServicio.obtenerTotalUsuariosActivos()
    cards.push({
      titulo: 'Usuarios activos',
      contador: usuarios,
      icono: 'group',
      ruta: '/admin/usuarios',
    })

    // PLANTILLAS
    const idsExcluir = [
      ID_PLANTILLA_DOCUMENTO_EXTERNO_DIGITAL,
      ID_PLANTILLA_DOCUMENTO_EXTERNO_PRESENCIAL,
    ]
    const plantillas =
      await this.plantillaServicio.obtenerTotalPlantillasPorEstado(
        [EstadoPlantilla.PUBLICADO],
        idsExcluir
      )
    cards.push({
      titulo: 'Plantillas publicadas',
      contador: plantillas,
      icono: 'article',
      ruta: '/admin/tipos-documento',
    })

    // VENTANILLAS
    const ventanillas = await this.ventanillaServicio.contarVentanillasActivas()
    cards.push({
      titulo: 'Ventanillas activas',
      contador: ventanillas,
      icono: 'business',
      ruta: '/admin/ventanillas',
    })

    return cards
  }

  private async obtenerCardsDashboardVentanilla(
    idVentanilla: string,
    usuarioAuditoria: string
  ) {
    const cards: RespuestaCardDto[] = []

    // HOJAS DE RUTA
    const hojasRuta =
      await this.consultasHojaRutaServicio.obtenerTotalHojasRutaPorVentanilla(
        idVentanilla,
        [OrigenHojaRuta.EXTERNO_FISICO],
        usuarioAuditoria
      )
    cards.push({
      titulo: 'Tus solicitudes recepcionadas',
      contador: hojasRuta,
      icono: 'description',
    })

    // SOLICITUDES VENTANILLA DIGITAL
    const solicitudesVentanillaDigital =
      await this.derivacionServicio.obtenerTotalHojasRutaDerivadasAParticipante(
        idVentanilla,
        ParamTipoParticipanteHR.VENTANILLA,
        [OrigenHojaRuta.EXTERNO_DIGITAL]
      )
    cards.push({
      titulo: 'Solicitudes digitales',
      contador: solicitudesVentanillaDigital,
      icono: 'description',
    })

    const hojasRutaPendientes =
      await this.consultasHojaRutaServicio.obtenerPendientesPorIdTipoParticipante(
        [idVentanilla],
        ParamTipoParticipanteHR.VENTANILLA,
        usuarioAuditoria
      )
    cards.push({
      titulo: 'Solicitudes pendientes',
      contador: hojasRutaPendientes,
      icono: 'description',
    })

    return cards
  }

  private async obtenerCardsDashboardFuncionario(
    usuarioAuditoria: string,
    idCargo: string
  ) {
    const cards: RespuestaCardDto[] = []

    const documentosPendientes =
      await this.documentoServicio.obtenerTotalDocumentosPendientes(
        usuarioAuditoria,
        idCargo
      )
    cards.push({
      titulo: 'Documentos pendientes',
      contador: documentosPendientes,
      icono: 'description',
    })

    const hojasRutaPendientesTitular =
      await this.consultasHojaRutaServicio.obtenerPendientesPorIdTipoParticipante(
        [idCargo],
        ParamTipoParticipanteHR.CARGO,
        usuarioAuditoria
      )
    cards.push({
      titulo: `Correspondencia pendiente`,
      contador: hojasRutaPendientesTitular,
      icono: 'folder',
    })

    const hojasRutasDerivadas =
      await this.consultasHojaRutaServicio.obtenerCorrespondenciaAtendidaPorIdTipoParticipante(
        [idCargo],
        ParamTipoParticipanteHR.CARGO,
        usuarioAuditoria
      )
    cards.push({
      titulo: 'Correspondencia atendida',
      contador: hojasRutasDerivadas,
      icono: 'send', // 'forward_to_inbox'
    })

    return cards
  }

  private async obtenerCardsDashboardGestorCorrespondencia(
    idGestorCorrrespondencia: string,
    usuarioAuditoria: string
  ) {
    const cards: RespuestaCardDto[] = []

    const hojasRutasDerivadas =
      await this.derivacionServicio.obtenerTotalDerivacionesPorUsuario(
        usuarioAuditoria,
        idGestorCorrrespondencia
      )
    cards.push({
      titulo: 'Hojas de ruta atentidas',
      contador: hojasRutasDerivadas,
      icono: 'send', // 'forward_to_inbox'
    })

    return cards
  }

  private async obtenerCardsDashboardGestorSalida(idGestorSalida: string) {
    const cards: RespuestaCardDto[] = []

    const solicitudesPendientes =
      await this.solicitudesSalientesRepositorio.obtenerTotalSolicitudesPendientes(
        idGestorSalida
      )
    cards.push({
      titulo: 'Solicitudes pendientes',
      contador: solicitudesPendientes,
      icono: 'send',
    })

    const documentosEnviados =
      await this.solicitudesSalientesRepositorio.obtenerTotalSolicitudesExternaSalida(
        idGestorSalida,
        SolicitudesExternasSalidaEstado.ENVIADO
      )

    cards.push({
      titulo: 'Solicitudes enviadas',
      contador: documentosEnviados,
      icono: 'forward_to_inbox',
    })

    const documentosEnviadosRecepcionados =
      await this.solicitudesSalientesRepositorio.obtenerTotalSolicitudesExternaSalida(
        idGestorSalida,
        SolicitudesExternasSalidaEstado.ACEPTADO
      )

    cards.push({
      titulo: 'Solicitudes aceptadas por entidad',
      contador: documentosEnviadosRecepcionados,
      icono: 'folder_check',
    })

    return cards
  }

  // #endregion

  // #region OBTENER CHARTS DASHBOARD
  private async obtenerChartsDashboardAdministradorEntidad(
    usuarioAuditoria: string,
    idRegional?: string
  ) {
    this.logger.debug('usuarioAuditoria para dashboard', usuarioAuditoria)
    const charts: RespuestaGraficosChartsDto[] = []
    const totalHojasRutaPorOrigen =
      await this.consultasHojaRutaServicio.obtenerTotalHojasRutaPorOrigen()

    const datosOrdenamos = totalHojasRutaPorOrigen.reduce((acc, hojaRuta) => {
      const fecha = dayjs(hojaRuta.fecha).toDate()
      const mes = fecha.getMonth()
      const origen =
        hojaRuta.origen === OrigenHojaRuta.INTERNO
          ? 'Interno'
          : hojaRuta.origen === OrigenHojaRuta.EXTERNO_DIGITAL
            ? 'Digitales'
            : 'Ventanilla Física'

      if (!acc[origen]) {
        acc[origen] = Array(12).fill(0)
      }

      acc[origen][mes] = hojaRuta.total

      return acc
    }, {})
    const mesActual = dayjs().month()
    Object.keys(datosOrdenamos).forEach((key) => {
      datosOrdenamos[key] = datosOrdenamos[key].slice(0, mesActual + 1)
    })

    const nombreMesesDinamicos = this.obtenerMesesChart(mesActual)

    charts.push({
      titulo: {
        aling: 'left',
        texto: 'Hojas de ruta por origen',
        textoMinimizado: 'Hojas de ruta',
      },
      categorias: nombreMesesDinamicos,
      graficoSeries: Object.keys(datosOrdenamos).map((key) => {
        return {
          name: key,
          data: datosOrdenamos[key],
        }
      }),
      type: 'area',
    })

    const hojasRutaCerradas =
      await this.consultasHojaRutaServicio.obtenerTotalHojasRuta(
        [
          OrigenHojaRuta.INTERNO,
          OrigenHojaRuta.EXTERNO_FISICO,
          OrigenHojaRuta.EXTERNO_DIGITAL,
        ],
        [EstadoHojaRuta.CERRADO],
        idRegional
      )

    const hojasRuta =
      await this.consultasHojaRutaServicio.obtenerTotalHojasRuta(
        [
          OrigenHojaRuta.INTERNO,
          OrigenHojaRuta.EXTERNO_FISICO,
          OrigenHojaRuta.EXTERNO_DIGITAL,
        ],
        [
          EstadoHojaRuta.NUEVO,
          EstadoHojaRuta.CREADO,
          EstadoHojaRuta.EN_PROCESO,
        ],
        idRegional
      )

    const porcentajeHojasRutaCerradas = this.calcularPorcentaje(
      hojasRuta,
      hojasRutaCerradas
    )

    charts.push({
      titulo: {
        aling: 'center',
        texto: 'Hojas de ruta cerradas',
        textoMinimizado: 'Hojas de ruta cerradas',
      },
      labels: [`Hojas de ruta`],
      graficoSeries: [`${porcentajeHojasRutaCerradas}`],
      type: 'radialBar',
    })

    const documentosFirmados =
      await this.documentoServicio.obtenerTotalDocumentos(
        [EstadoDocumento.FIRMADO],
        undefined,
        idRegional
      )

    const documentos = await this.documentoServicio.obtenerTotalDocumentos(
      [EstadoDocumento.REVISADO, EstadoDocumento.FIRMADO],
      undefined,
      idRegional
    )

    const porcentajeDocumentosFirmados = this.calcularPorcentaje(
      documentos,
      documentosFirmados
    )
    charts.push({
      titulo: {
        aling: 'center',
        texto: 'Documentos firmados',
        textoMinimizado: 'Documentos firmados',
      },
      labels: [`Documentos`],
      graficoSeries: [`${porcentajeDocumentosFirmados}`],
      type: 'radialBar',
    })

    // SOLICITUDES CIUDADANO ATENDIDAS
    const solicitudesAtendidas =
      await this.consultasHojaRutaServicio.obtenerTotalHojasRuta(
        [OrigenHojaRuta.EXTERNO_DIGITAL],
        [EstadoHojaRuta.CERRADO],
        idRegional
      )

    const solicitudes =
      await this.consultasHojaRutaServicio.obtenerTotalHojasRuta(
        [OrigenHojaRuta.EXTERNO_DIGITAL],
        [EstadoHojaRuta.EN_PROCESO],
        idRegional
      )

    const porcentajeSolciitudesAtendidas = this.calcularPorcentaje(
      solicitudes,
      solicitudesAtendidas
    )

    charts.push({
      titulo: {
        aling: 'center',
        texto: 'Solicitudes atendidas',
        textoMinimizado: 'Solicitudes atendidas',
      },
      labels: [`Solicitudes`],
      graficoSeries: [`${porcentajeSolciitudesAtendidas}`],
      type: 'radialBar',
    })

    return charts
  }

  private async obtenerChartsFuncionario(usuarioAuditoria: string) {
    const charts: RespuestaGraficosChartsDto[] = []

    const totalDocumentos: {
      total: string
      fecha: string
    }[] =
      await this.documentoServicio.obtenerTotalDocumentosCreadosPorUsuarioMes(
        usuarioAuditoria
      )

    const totalHojasRuta: {
      total: string
      fecha: string
    }[] =
      await this.consultasHojaRutaServicio.obtenerTotalHojasRutaCreadasPorUsuario(
        usuarioAuditoria
      )

    this.logger.debug(
      `totalDocumentos usuarioID ${usuarioAuditoria}`,
      totalDocumentos
    )
    this.logger.debug(
      `totalHojasRuta usuarioID ${usuarioAuditoria}`,
      totalHojasRuta
    )

    const documentosOrdenados = this.darFormatoCharts(
      totalDocumentos,
      'Documentos'
    )

    const hojasRutaOrdenados = this.darFormatoCharts(
      totalHojasRuta,
      'Hojas de Ruta'
    )
    const mesActual = dayjs().month()
    const nombreMesesDinamicos = this.obtenerMesesChart(mesActual)

    // JUSTAMOS HOJAS DE RUTA Y DOCUMENTOS
    const datosOrdenamos = {
      ...documentosOrdenados,
      ...hojasRutaOrdenados,
    }

    charts.push({
      titulo: {
        aling: 'left',
        texto: 'Correspondencia generada',
        textoMinimizado: 'Correspondencia',
      },
      categorias: nombreMesesDinamicos,
      graficoSeries: Object.keys(datosOrdenamos).map((key) => {
        return {
          name: key,
          data: datosOrdenamos[key],
        }
      }),
      type: 'bar',
    })

    return charts
  }

  private async obtenerChartsVentanilla(usuarioAuditoria: string) {
    const charts: RespuestaGraficosChartsDto[] = []
    const solicitudesIngresadas: {
      total: number
      solicitante: ParamSolicitante
      fecha: string
    }[] =
      await this.consultasHojaRutaServicio.obtenerTotalHojasRutaPorSolicitante(
        [
          ParamSolicitante.PERSONA_NATURAL,
          ParamSolicitante.ENTIDAD_PUBLICA,
          ParamSolicitante.ENTIDAD_PRIVADA,
        ],
        [OrigenHojaRuta.EXTERNO_FISICO],
        usuarioAuditoria
      )

    const solicitudesOrdenadas = solicitudesIngresadas.reduce(
      (acc, hojaRuta) => {
        const fecha = dayjs(hojaRuta.fecha).toDate()
        const mes = fecha.getMonth()
        const origen =
          hojaRuta.solicitante === ParamSolicitante.ENTIDAD_PRIVADA
            ? 'Entidad Privada'
            : hojaRuta.solicitante === ParamSolicitante.PERSONA_NATURAL
              ? 'Persona Natural'
              : 'Entidad Publica'

        if (!acc[origen]) {
          acc[origen] = Array(12).fill(0)
        }

        acc[origen][mes] = hojaRuta.total

        return acc
      },
      {}
    )

    const mesActual = dayjs().month()
    Object.keys(solicitudesOrdenadas).forEach((key) => {
      solicitudesOrdenadas[key] = solicitudesOrdenadas[key].slice(
        0,
        mesActual + 1
      )
    })

    const nombreMesesDinamicos = this.obtenerMesesChart(mesActual)

    charts.push({
      titulo: {
        aling: 'left',
        texto: 'Solicitudes recepcionadas por tipo de solicitante',
        textoMinimizado: 'Solicitudes',
      },
      categorias: nombreMesesDinamicos,
      graficoSeries: Object.keys(solicitudesOrdenadas).map((key) => {
        return {
          name: key,
          data: solicitudesOrdenadas[key],
        }
      }),
      type: 'bar',
    })

    return charts
  }

  private darFormatoCharts(
    datos: { fecha: string; total: string }[],
    nombreOrigen: string
  ) {
    const datosOrdenamos = datos.reduce(
      (acc, doc) => {
        const fecha = dayjs(doc.fecha).toDate()
        const mes = fecha.getMonth()
        const origen = nombreOrigen

        if (!acc[origen]) {
          acc[origen] = Array(12).fill(0)
        }

        acc[origen][mes] = Number(doc.total)

        return acc
      },
      {} as Record<string, number[]>
    )

    const mesActual = dayjs().month()
    Object.keys(datosOrdenamos).forEach((key) => {
      datosOrdenamos[key] = datosOrdenamos[key].slice(0, mesActual + 1)
    })

    return datosOrdenamos
  }

  private obtenerMesesChart(mesActual: number) {
    const nombreMesesDinamicos: string[] = []
    for (let i: number = 0; i <= mesActual; i++) {
      nombreMesesDinamicos.push(
        dayjs().locale('es').month(i).format('MMMM').toUpperCase()
      )
    }
    return nombreMesesDinamicos
  }

  private calcularPorcentaje(total: number, totalCerrados: number): number {
    const porcentaje = (totalCerrados * 100) / total

    // SI EL PORCENTAJE ES INFINITO O NAN, SE ASIGNA 0
    if (isNaN(Number(porcentaje)) || !isFinite(Number(porcentaje))) {
      return 0
    }

    return Number(porcentaje.toFixed(0))
  }
}
