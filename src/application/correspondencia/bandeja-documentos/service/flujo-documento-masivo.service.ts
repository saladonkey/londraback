import { Injectable, PreconditionFailedException } from '@nestjs/common'
import { BaseService } from '../../../../common/base'
import {
  DocumentoFlujoAprobacionType,
  ParticipantePropietarioDocType,
  ParticipantesDocumentoType,
} from '../constant'
import { EntityManager } from 'typeorm'
import { EstadoHojaRuta, OrigenHojaRuta } from '../../hojas-ruta/constant'
import { EtiquetaComponente } from '../../../componentes'
import { ValorDocumentoMasivoType } from '../../../componentes/documento-masivo/types'
import {
  HojaRutaService,
  ParticipanteHojaRutaService,
} from '../../hojas-ruta/service'
import {
  ComponentesDocumentoService,
  DocumentoService,
} from '../../documentos/service'
import { DatoDto, DatosPlantillaDocumentoDto } from '../../documentos/dto'
import {
  EstadoDocumento,
  ResumenJSON,
  TipoCreacionDocumento,
} from '../../documentos/constant'
import {
  ParamBandeja,
  ParamSolicitante,
  ParamTipoAsignacionCargo,
  ParamTipoParticipacionDoc,
  ParamTipoParticipanteHR,
} from '../../../../common/constants/parametro.enum'
import { DerivacionService } from '../../derivaciones/service'
import { RevisionDocService } from '../../revisiones-doc/service'
import { EstadoRevision } from '../../revisiones-doc/contant'
import { OrigenCite } from '../../gestor-cites/constant'
import dayjs from 'dayjs'
import { GestorCiteService } from '../../gestor-cites/service'
import { UsuarioExtendidoService } from '../../../../core/usuario/service/usuarioExtendido.service'
import { UsuarioCargoEstado } from '../../../admin/cargos/constant'
import { UtilService } from '../../../../common/lib/util.service'
import { DatoJSON } from '../../../admin/plantillas/constant'

@Injectable()
export class FlujoDocumentoMasivoService extends BaseService {
  constructor(
    private hojaRutaServicio: HojaRutaService,
    private participanteHojaRutaServicio: ParticipanteHojaRutaService,
    private documentoServicio: DocumentoService,
    private componentesDocumentoService: ComponentesDocumentoService,
    private derivacionServicio: DerivacionService,
    private revisionDocServicio: RevisionDocService,
    private gestorCiteServicio: GestorCiteService,
    private usuarioExtendidoServicio: UsuarioExtendidoService
  ) {
    super()
  }

  async aprobarDocumentoInternoMasivo(
    origenHR: OrigenHojaRuta,
    documento: DocumentoFlujoAprobacionType,
    hojaRuta: {
      id: string
      asunto: string
      estado: EstadoHojaRuta
      cite?: string
    },
    usuarioPropietarioDoc: ParticipantePropietarioDocType,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    if (
      !usuarioPropietarioDoc.idRegional ||
      !usuarioPropietarioDoc.idOrganismo
    ) {
      throw new PreconditionFailedException(
        'No se pudo encontrar el organismo del usuario propietario.'
      )
    }

    if (!usuarioPropietarioDoc.idCargo || !usuarioPropietarioDoc.nombreCargo) {
      throw new PreconditionFailedException(
        'No se pudo encontrar el cargo de usuario propietario del documento.'
      )
    }

    if (!documento.cicloActual) {
      throw new PreconditionFailedException(
        'No se pudo encontrar las revisiones del documento.'
      )
    }

    const componenteDocumentoMasivo = documento.datosPlantilla.componentes.find(
      (comp) => comp.componente.etiqueta === EtiquetaComponente.documentoMasivo
    )

    if (!componenteDocumentoMasivo) {
      throw new PreconditionFailedException(
        'No se pudo encontrar el componente de documento masivo.'
      )
    }

    const valorCompDocumentoMasivo = documento.datos.find(
      (dato) =>
        dato.clave ===
        `${componenteDocumentoMasivo.componente.etiqueta}_${componenteDocumentoMasivo.posicion}`
    )

    if (!valorCompDocumentoMasivo) {
      throw new PreconditionFailedException(
        'No se pudo encontrar el valor del componente de documento masivo.'
      )
    }

    const itemsDocumentoMasivo: ValorDocumentoMasivoType =
      valorCompDocumentoMasivo.valor.valor as ValorDocumentoMasivoType

    if (
      !itemsDocumentoMasivo.para.length ||
      itemsDocumentoMasivo.para.length === 0
    ) {
      throw new PreconditionFailedException(
        'No se pudo encontrar los destinatarios del documento masivo.'
      )
    }

    const revisionesDocInicial =
      await this.revisionDocServicio.listarRevisionesPorDocumento(
        documento.idDocumento,
        documento.cicloActual,
        transaction
      )

    const documentoParticipantes: {
      idDocumento: string
      datosDocumento: Array<{ id: string; clave: string; valor: DatoJSON }>
      plantilla: DatosPlantillaDocumentoDto
      participantes: ParticipantesDocumentoType[]
    }[] = []

    // CREAMOS UN DOCUMENTO CON HOJA DE RUTA POR CADA USUARIO PARA
    for (const [index, participante] of itemsDocumentoMasivo.para.entries()) {
      const valorDocumentoMasivo: ValorDocumentoMasivoType = {
        para: [participante],
        de: itemsDocumentoMasivo.de,
        via: itemsDocumentoMasivo.via,
        enviarMasivo: itemsDocumentoMasivo.enviarMasivo,
      }

      const valoresDocumento = documento.datos.map((dato) => {
        if (dato.clave === valorCompDocumentoMasivo.clave) {
          return {
            ...dato,
            valor: {
              tipo: dato.valor.tipo,
              valor: valorDocumentoMasivo,
            },
          }
        }
        return dato
      })

      const valoresDocumentoOrdenados = valoresDocumento.sort(
        (a, b) => Number(a.id) - Number(b.id)
      )

      const valores: DatoDto[] = []
      for (const dato of valoresDocumentoOrdenados) {
        const componente = documento.datosPlantilla.componentes.find(
          (comp) =>
            `${comp.componente.etiqueta}_${comp.posicion}` === dato.clave
        )

        if (!componente) {
          continue
        }

        valores.push({
          etiqueta: componente?.componente.etiqueta,
          valor: {
            tipo: componente.componente.valorInicial.tipo,
            valor: dato.valor.valor,
          },
        })
      }

      // AL PRIMER PARTICIPANTE ASIGNAMOS EL DOCUMENTO QUE YA CUMPLIÓ EL FLUJO DE APROBACIÓN
      if (index === 0) {
        // OBTENEMOS EL COMPONENTE DE DOCUMENTO MASIVO
        const componenteDocumentoMasivo =
          documento.datosPlantilla.componentes.find(
            (comp) =>
              comp.componente.etiqueta === EtiquetaComponente.documentoMasivo
          )
        const valorActualizar = documento.datos.find(
          (item) =>
            item.clave ===
            `${EtiquetaComponente.documentoMasivo}_${componenteDocumentoMasivo?.posicion}`
        )

        if (valorActualizar) {
          await this.componentesDocumentoService.actualizarValorComponente(
            valorActualizar.id,
            { tipo: 'object', valor: valorDocumentoMasivo },
            usuarioAuditoria,
            transaction
          )
        }

        await this.enviarDocumentoConHojaDeRuta(
          origenHR,
          hojaRuta.id,
          {
            id: documento.idDocumento,
            datosPlantilla: documento.datosPlantilla,
            resumen: documento.resumen,
          },
          {
            idOrganismo: usuarioPropietarioDoc.idOrganismo,
            idCargo: usuarioPropietarioDoc.idCargo,
            idUsuario: usuarioPropietarioDoc.idUsuario,
            idRegional: usuarioPropietarioDoc.idRegional,
            nombreCargo: usuarioPropietarioDoc.nombreCargo,
          },
          {
            tipo: ParamTipoParticipanteHR.CARGO,
            idTipo: participante.idTipo,
            esInterino: participante.cargoInterino,
            idUsuario: participante.idUsuario,
          },
          usuarioAuditoria,
          transaction
        )

        for (const participante of revisionesDocInicial) {
          // ELIMINAMOS LA TAREA DEL DOCUMENTO A TODOS LOS PARTICIPANTES
          await this.participanteHojaRutaServicio.actualizarTareasParticipanteHRDocumento(
            {
              idDocumentoTareaCompletado: documento.idDocumento,
              participeEnHojaRuta: true,
            },
            {
              idHojaRuta: hojaRuta.id,
              idUsuario: participante.participanteDoc.idUsuario,
              idTipoParticipante: participante.participanteDoc.idCargo || '0',
              tipoParticipante: ParamTipoParticipanteHR.CARGO,
              participanteInterino:
                participante.participanteDoc.participanteInterino,
            },
            usuarioAuditoria,
            transaction
          )
        }

        documentoParticipantes.push({
          idDocumento: documento.idDocumento,
          datosDocumento: valoresDocumentoOrdenados,
          plantilla: documento.datosPlantilla,
          participantes: revisionesDocInicial.map(
            (part) => part.participanteDoc
          ),
        })

        continue
      }

      // CREAR DOCUMENTO POR PARTICIPANTE
      const { nuevoDocumento, nuevaHojaRuta, participantePropietario } =
        await this.generarDocumentoPorParticipante(
          {
            idOrganismo: usuarioPropietarioDoc.idOrganismo,
            idCargo: usuarioPropietarioDoc.idCargo,
            esInterino:
              usuarioPropietarioDoc.tipoAsignacionCargo ===
              ParamTipoAsignacionCargo.INTERINO,
            idUsuario: usuarioPropietarioDoc.idUsuario,
            nombre: usuarioPropietarioDoc.nombrePersona,
            titulo: usuarioPropietarioDoc.nombreCargo,
            genero: usuarioPropietarioDoc?.genero,
            fotoPerfil: usuarioPropietarioDoc?.fotoPerfil,
          },
          {
            resumen: documento.resumen,
            datosPlantilla: documento.datosPlantilla,
            valores: valores,
          },
          {
            asunto: hojaRuta.asunto,
          },
          usuarioPropietarioDoc.idUsuario,
          transaction
        )

      const nroCiclo = 1
      // CREAMOS EL FLUJO DE APROBACIÓN DE CADA DOCUMENTO
      const { idRevisionDoc, idRevision } =
        await this.revisionDocServicio.crearRevision(
          {
            idDocumento: nuevoDocumento.id,
            idRevisionDoc: undefined,
            nroCiclo: nroCiclo,
            ordenParticipacion: 1, // DE PROPIETARIO
            idParticipanteDoc: participantePropietario.id,
          },
          usuarioPropietarioDoc.idUsuario,
          transaction
        )

      const participantesDoc =
        await this.documentoServicio.listarParticipantesActivosPorDocumento(
          nuevoDocumento.id,
          nroCiclo,
          transaction
        )

      for (const revisionParticipante of revisionesDocInicial) {
        const esParticipantePropietario =
          revisionParticipante.participanteDoc.idUsuario ===
            usuarioPropietarioDoc.idUsuario &&
          revisionParticipante.participanteDoc.tipoParticipacion ===
            ParamTipoParticipacionDoc.PROPIETARIO

        if (esParticipantePropietario) {
          const revisionParticipantePropietarioDE = revisionesDocInicial.find(
            (part) =>
              part.participanteDoc.idUsuario ===
                usuarioPropietarioDoc.idUsuario &&
              part.participanteDoc.tipoParticipacion ===
                ParamTipoParticipacionDoc.DE
          )

          await this.revisionDocServicio.marcarVistoBuenoFlujoDocMasivo(
            idRevision, // ID REVISION DEL PROPIETARIO DEL DOCUMENTO
            revisionParticipante.fechaAsignacion,
            revisionParticipantePropietarioDE?.fechaRevision ||
              dayjs().toDate(),
            usuarioPropietarioDoc.idUsuario,
            transaction
          )
          continue
        }

        const participanteDoc = participantesDoc.find(
          (part) =>
            part.idUsuario === revisionParticipante.participanteDoc.idUsuario &&
            part.idCargo === revisionParticipante.participanteDoc.idCargo &&
            part.tipoParticipacion ===
              revisionParticipante.participanteDoc.tipoParticipacion
        )

        if (!participanteDoc) continue

        await this.revisionDocServicio.crearRevisionDocParticipante(
          {
            ordenParticipacion: revisionParticipante.ordenParticipacion,
            fechaAsignacion: revisionParticipante.fechaAsignacion,
            nroCiclo: nroCiclo,
            idParticipanteDoc: participanteDoc.id,
            idRevisionDoc: idRevisionDoc,
            fechaRevision:
              revisionParticipante.fechaRevision || dayjs().toDate(),
            estado: EstadoRevision.APROBADO,
          },
          usuarioPropietarioDoc.idUsuario,
          transaction
        )
      }

      await this.enviarDocumentoConHojaDeRuta(
        OrigenHojaRuta.INTERNO, // SE AGREGA INTERNO DEBIDO A QUE SE ESTÁN GENERANDO NUEVAS HOJAS DE RUTA
        nuevaHojaRuta.id,
        {
          id: nuevoDocumento.id,
          datosPlantilla: documento.datosPlantilla,
          resumen: documento.resumen,
        },
        {
          idOrganismo: usuarioPropietarioDoc.idOrganismo,
          idCargo: usuarioPropietarioDoc.idCargo,
          idUsuario: usuarioPropietarioDoc.idUsuario,
          idRegional: usuarioPropietarioDoc.idRegional,
          nombreCargo: usuarioPropietarioDoc.nombreCargo,
        },
        {
          tipo: ParamTipoParticipanteHR.CARGO,
          idTipo: participante.idTipo,
          esInterino: participante.cargoInterino,
          idUsuario: participante.idUsuario,
        },
        usuarioPropietarioDoc.idUsuario,
        transaction
      )

      // MOSTRAMOS A LOS PARTICIPANTES DEL FLUJO DE APROBACIÓN DEL DOCUMENTO LA HOJA DE UTA EN SU BANDEJA
      for (const participanteRevision of revisionesDocInicial) {
        if (!participanteRevision.participanteDoc.idCargo) {
          // SI NO TIENE CARGO ASIGNADO SE OMITE AL PARTICIPANTE
          continue
        }

        if (
          participante.idTipo ===
            participanteRevision.participanteDoc.idCargo &&
          participante.idUsuario ===
            participanteRevision.participanteDoc.idUsuario
        ) {
          //SI EL USUARIO DESTINO DEL DOCUMENTO MASIVO FORMO PARTE DEL FLUJO DE APROBACIÓN DEL DOCUMENTO SE OMITE EL MOVER DE BANDEJA LA HOJA DE RUTA
          continue
        }

        await this.participanteHojaRutaServicio.actualizarCrearBandejaParticipanteHRDocumento(
          {
            bandeja: ParamBandeja.HOJAS_RUTA_ATENDIDAS,
            estaConmigo: false,
            participeEnHR: true,
            documentosEnLosQueParticipe: [nuevoDocumento.id],
            derivacionAutomaticaConfigurada: false,
          },
          {
            tipoParticipante: ParamTipoParticipanteHR.CARGO,
            idUsuario: participanteRevision.participanteDoc.idUsuario,
            idTipoParticipante: participanteRevision.participanteDoc.idCargo,
            idHojaRuta: nuevaHojaRuta.id,
            participanteInterino:
              participanteRevision.participanteDoc.participanteInterino,
          },
          usuarioPropietarioDoc.idUsuario,
          transaction
        )
      }

      documentoParticipantes.push({
        idDocumento: nuevoDocumento.id,
        datosDocumento: valoresDocumentoOrdenados,
        plantilla: documento.datosPlantilla,
        participantes: participantesDoc,
      })
    }

    for (const participante of revisionesDocInicial) {
      // ELIMINAMOS LA TAREA DEL DOCUMENTO A TODOS LOS PARTICIPANTES
      await this.participanteHojaRutaServicio.actualizarTareasParticipanteHRDocumento(
        {
          idDocumentoTareaCompletado: documento.idDocumento,
          participeEnHojaRuta: true,
        },
        {
          idHojaRuta: hojaRuta.id,
          idUsuario: participante.participanteDoc.idUsuario,
          idTipoParticipante: participante.participanteDoc.idCargo || '0',
          tipoParticipante: ParamTipoParticipanteHR.CARGO,
          participanteInterino:
            participante.participanteDoc.participanteInterino,
        },
        usuarioAuditoria,
        transaction
      )
    }

    // SE RETORNAN LOS DOCUMENTOS CON PARTICIPANTES PARA GENERAR LOS REGISTROS PENDIENTES DE APROBACIÓN
    return documentoParticipantes
  }

  private async enviarDocumentoConHojaDeRuta(
    origenHR: OrigenHojaRuta,
    idHojaRuta: string,
    documento: {
      id: string
      datosPlantilla: DatosPlantillaDocumentoDto
      resumen: ResumenJSON
    },
    usuarioPropietarioDoc: {
      idOrganismo: string
      idCargo: string
      idUsuario: string
      idRegional: string | undefined
      nombreCargo: string
    },
    participanteADerviar: {
      tipo: ParamTipoParticipanteHR
      idTipo: string
      esInterino?: boolean | null
      idUsuario: string
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    // GENERAR CITE HOJA DE RUTA
    const { nuevoCite } = await this.generarCiteHojaRuta(
      idHojaRuta,
      usuarioPropietarioDoc.idRegional,
      usuarioAuditoria,
      transaction
    )

    // GENERAMOS EL CITE DE CADA DOCUMENTO
    await this.componentesDocumentoService.actualizarCompCiteDocumento(
      {
        id: documento.id,
        plantilla: documento.datosPlantilla,
        idOrganismo: usuarioPropietarioDoc.idOrganismo,
        estado: EstadoDocumento.REVISADO,
        resumen: documento.resumen,
        idRegional: usuarioPropietarioDoc.idRegional,
      },
      nuevoCite,
      TipoCreacionDocumento.CREAR,
      {
        idUsuarioPropietario: usuarioPropietarioDoc.idUsuario,
        idTipo: usuarioPropietarioDoc.idCargo,
        tipoParticipate: ParamTipoParticipanteHR.CARGO,
        nombreTipo: usuarioPropietarioDoc.nombreCargo,
      },
      usuarioPropietarioDoc.idUsuario,
      transaction
    )

    const usuarioADerivar =
      await this.usuarioExtendidoServicio.buscarUsuarioInternoPorId(
        participanteADerviar.idUsuario
      )

    if (!usuarioADerivar) {
      throw new PreconditionFailedException(
        `No se pudo encontrar al usuario del documento masivo.`
      )
    }

    let nombreTipoDestino: string | undefined
    switch (participanteADerviar.tipo) {
      case ParamTipoParticipanteHR.CARGO: {
        const cargoDestino = usuarioADerivar.usuarioCargo.find(
          (cargo) =>
            cargo.tipoAsignacion === ParamTipoAsignacionCargo.TITULAR &&
            cargo.estado === UsuarioCargoEstado.ACTIVO
        )
        nombreTipoDestino = cargoDestino?.cargo.nombre
        break
      }
      case ParamTipoParticipanteHR.VENTANILLA: {
        const ventanillaDestino = usuarioADerivar.usuarioVentanillaList.find(
          (ventanilla) => ventanilla.estado === UsuarioCargoEstado.ACTIVO
        )?.ventanilla

        nombreTipoDestino = ventanillaDestino?.nombre
        break
      }
      case ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA: {
        const gestorDestino = usuarioADerivar.usuarioGestorList.find(
          (gestor) => gestor.estado === UsuarioCargoEstado.ACTIVO
        )?.gestorCorrespondencia

        nombreTipoDestino = gestorDestino?.nombre
        break
      }
      default:
        throw new PreconditionFailedException(
          'El rol para la transferencia del usuario destino no es valido.'
        )
    }

    // DERIVAMOS LA HOJA DE RUTA
    await this.derivacionServicio.actualizarBandejaDerivacion(
      {
        id: idHojaRuta,
        estado: EstadoHojaRuta.CREADO,
        origen: origenHR,
      },
      documento.id,
      {
        tipo: participanteADerviar.tipo,
        idTipo: participanteADerviar.idTipo,
        esInterino: participanteADerviar.esInterino,
        idUsuario: participanteADerviar.idUsuario,
        nombre: UtilService.armarNombreCompleto(usuarioADerivar.persona),
        nombreTipoParticipante: nombreTipoDestino || '',
      },
      {
        idUsuario: usuarioPropietarioDoc.idUsuario,
        proveido: '-',
      },
      usuarioPropietarioDoc.idUsuario,
      transaction
    )

    return {
      citeHR: nuevoCite,
    }
  }

  private async generarDocumentoPorParticipante(
    usuarioPropietarioDoc: {
      idOrganismo: string
      idCargo: string
      esInterino: boolean
      idUsuario: string
      nombre: string
      titulo: string
      genero?: string | null
      fotoPerfil?: string | null
    },
    documento: {
      resumen: ResumenJSON
      datosPlantilla: DatosPlantillaDocumentoDto
      valores: DatoDto[]
    },
    hojaRuta: {
      asunto: string
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const { nuevoDocumento, participantePropietario } =
      await this.documentoServicio.crearDocumento(
        {
          idOrganismo: usuarioPropietarioDoc.idOrganismo,
          valores: documento.valores,
          resumen: documento.resumen,
          datosPlantilla: documento.datosPlantilla,
        },
        {
          id: usuarioPropietarioDoc.idCargo,
          esInterino: usuarioPropietarioDoc.esInterino,
        },
        usuarioPropietarioDoc.idUsuario,
        transaction
      )

    const datosParticipante = {
      idUsuario: usuarioPropietarioDoc.idUsuario,
      idTipoParticipante: usuarioPropietarioDoc.idCargo,
      tipoParticipante: ParamTipoParticipanteHR.CARGO,
      titulo: usuarioPropietarioDoc.titulo,
      participanteInterino: usuarioPropietarioDoc.esInterino,
    }
    const nuevaHojaRuta = await this.hojaRutaServicio.crearHojaRuta(
      {
        asunto: hojaRuta.asunto,
        idDocumento: nuevoDocumento.id,
        solicitante: ParamSolicitante.USUARIO_INTERNO,
        idOrganismo: usuarioPropietarioDoc.idOrganismo,
        origenHojaRuta: OrigenHojaRuta.INTERNO,
        idHojaRutaPadre: null,
        estaConParticipante: {
          idTipo: usuarioPropietarioDoc.idCargo,
          idUsuario: usuarioPropietarioDoc.idUsuario,
          nombrePersona: usuarioPropietarioDoc.nombre,
          tipo: ParamTipoParticipanteHR.CARGO,
          titulo: usuarioPropietarioDoc.titulo,
          fechaAsignacion: dayjs().toDate(),
          proveido: '-',
        },
        datosSolicitante: {
          ...datosParticipante,
          nombrePersona: usuarioPropietarioDoc.nombre,
          genero: usuarioPropietarioDoc.genero,
          fotoPerfil: usuarioPropietarioDoc.fotoPerfil,
          solicitante: ParamSolicitante.USUARIO_INTERNO,
        },
        datosOrigen: {
          ...datosParticipante,
          origen: OrigenHojaRuta.INTERNO,
          nombre: usuarioPropietarioDoc.nombre,
        },
        idVentanillaOrigen: null,
      },
      {
        tipo: ParamTipoParticipanteHR.CARGO,
        idTipo: usuarioPropietarioDoc.idCargo,
        idUsuario: usuarioPropietarioDoc.idUsuario,
        esInterino: usuarioPropietarioDoc.esInterino,
      },
      { pendientes: [], ultimaTareaCompletada: null, documentosEnRevision: [] },
      usuarioPropietarioDoc.idUsuario,
      transaction
    )

    const derivacionInicial =
      await this.derivacionServicio.crearDerivacionInicial(
        {
          proveido: '-',
          tiempoEstimadoAtencion: null,
          idHojaRuta: nuevaHojaRuta.id,
          idDocumentoPrincipal: nuevoDocumento.id,
          tipoParticipante: ParamTipoParticipanteHR.CARGO,
          idTipoParticipante: usuarioPropietarioDoc.idCargo,
          participanteInterino: usuarioPropietarioDoc.esInterino,
        },
        usuarioAuditoria,
        transaction
      )

    await this.hojaRutaServicio.asociarDocumento(
      {
        idHojaRuta: nuevaHojaRuta.id,
        idDocumento: nuevoDocumento.id,
        idDerivacion: derivacionInicial.id,
      },
      usuarioAuditoria,
      transaction
    )

    return { nuevaHojaRuta, nuevoDocumento, participantePropietario }
  }

  private async generarCiteHojaRuta(
    idHojaRuta: string,
    idRegional: string | undefined,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const { nuevoCite, idCite } =
      await this.gestorCiteServicio.generarCiteHojaRuta(
        idHojaRuta,
        {
          idRegional: idRegional,
          origen: OrigenCite.INTERNO,
          copia: false,
        },
        usuarioAuditoria,
        transaction
      )

    await this.hojaRutaServicio.actualizarHojaRuta(
      idHojaRuta,
      {
        idCite: idCite.id,
        estado: EstadoHojaRuta.CREADO,
        fechaSolicitud: dayjs().toDate(),
      },
      usuarioAuditoria,
      transaction
    )

    return { nuevoCite, idCite }
  }
}
