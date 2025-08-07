import { Inject, Injectable, PreconditionFailedException } from '@nestjs/common'
import { BaseService } from '../../../../common/base'
import { DatoDto, DatosPlantillaDocumentoDto } from '../dto'
import { DatosParticipanteType } from '../../../../common/dto/abstract-controller.dto'
import { EtiquetaComponente } from '../../../componentes'
import {
  ParamBandeja,
  ParamClasificacion,
  ParamSolicitante,
  ParamTipoAsignacionCargo,
  ParamTipoParticipacionDoc,
  ParamTipoParticipanteHR,
} from '../../../../common/constants/parametro.enum'
import { UsuarioCargoEstado } from '../../../admin/cargos/constant'
import dayjs from 'dayjs'
import { DestinatarioDerivacionDto } from '../../solicitudes-ventanilla/dto/derivar-hoja-ruta.dto'
import { UtilService } from '../../../../common/lib/util.service'
import { UsuarioExtendidoService } from '../../../../core/usuario/service/usuarioExtendido.service'
import { Messages } from '../../../../common/constants/response-messages'
import { ComponentesDatosInicialesPlantillaType } from '../../bandeja-documentos/constant'
import {
  EstadoDocumento,
  EstadoParticipanteDoc,
  ResumenJSON,
  TipoCreacionDocumento,
} from '../constant'
import { EntityManager } from 'typeorm'
import { ValorCiteDto } from '../dto/crear-documento.dto'
import { GestorCiteService } from '../../gestor-cites/service'
import { DatoJSON } from '../../../admin/plantillas/constant'
import { ArchivoAdjuntoDocumentoInfo } from '../../bandeja-documentos/dto/detalle-documento.dto'
import {
  CamposRequeridos,
  ItemListaContactosType,
  ValorListaContactoType,
} from '../../../componentes/lista-contactos/types'
import { UsuarioEstado } from '../../../../core/usuario/entity/usuario.entity'
import {
  ConfigDerivacionAutomaticaType,
  ValorDerivacionAutomatica,
} from '../../../componentes/derivacion-automatica/types'
import { ValorFlujoAprobacionInvisible } from '../../../componentes/flujo-aprobacion-invisible/types'
import {
  ConfigFlujoAprobacionType,
  ValorFlujoAprobacion,
} from '../../../componentes/flujo-aprobacion/types'
import {
  ArchivoGeneradoRepository,
  DatoDocumentoRepository,
  DocumentoRepository,
  ParticipanteDocRepository,
  ReferenciaDocExternoRepository,
  ReferenciaDocRepository,
} from '../repository'
import {
  VALOR_CITE_DOCUMENTO,
  VALOR_CITE_HOJA_RUTA,
  VALOR_CODIGO,
  VALOR_FECHA,
} from '../../../componentes/cite/types'
import {
  SistemasExternosEnum,
  STORAGE_NFS_PATH_DOCUMENTOS,
  STORAGE_NFS_PATH_TEMPORAL,
} from '../../../../common/constants'
import { PlantillaService } from '../../../admin/plantillas/service'
import {
  ConfigArchivoAdjunto,
  ValorArchivoAdjunto,
} from '../../../componentes/archivo-adjunto/types'
import path from 'path'
import { DestinatarioService } from '../../../admin/destinatarios/service'
import {
  CamposRequeridosCompAnulacionDoc,
  ConfiguracionComponenteAnulacionDocumento,
  EstadosParaAnularDocumento,
  ItemComponenteAnulacionDocumento,
  ValorComponenteAnulacionDocumento,
} from '../../../componentes/anulacion-documento/types'
import {
  ConfiguracionDocumentoMasivoType,
  ValorDocumentoMasivoType,
} from '../../../componentes/documento-masivo/types'
import { DocumentoMasivoService } from '../../../componentes/documento-masivo/documento-masivo.service'
import {
  ConfiguracionRespuestaCiudadanoType,
  ValorRespuestaCiudadanoType,
} from '../../../componentes/respuesta-ciudadano/types'
import { RespuestaCiudadanoService } from '../../../componentes/respuesta-ciudadano/respuesta-ciudadano.service'
import { EstadoHojaRuta, OrigenHojaRuta } from '../../hojas-ruta/constant'
import { DerivacionAutomaticaService } from '../../../componentes/derivacion-automatica/derivacion-automatica.service'
import {
  getFileBase64,
  getHash256,
} from '../../../../common/lib/hash-sum.module'
import {
  FlujoAprobacionService,
  VerificarUsuarioCargoService,
} from '../../../componentes/flujo-aprobacion'
import { HojaRutaDetalleDocumento } from '../../bandeja-documentos/dto/respuesta-doc-datos-plantilla.dto'
import {
  ArchivoAdjuntoService,
  ProcesarArchivoType,
} from '../../../componentes/archivo-adjunto/archivo-adjunto.service'
import { ClasificacionService } from '../../../componentes/clasificacion'
import { CompCiteService } from '../../../componentes/cite/service/comp-cite.service'
import { TextoHTMLConfig } from '../../../componentes/texto-html/types'
import { TextoHtmlService } from '../../../componentes/texto-html/texto-html.service'
import { FormInputFechaService } from '../../../componentes/form-input-fecha/form-input-fecha.service'
import {
  ConfigFormInputFecha,
  ValorFormInputFecha,
} from '../../../componentes/form-input-fecha/types'
import { FormInputListaService } from '../../../componentes/form-input-lista/form-input-lista.service'
import {
  ConfigFormInputLista,
  ValorFormInputLista,
} from '../../../componentes/form-input-lista/types'
import { FormInputOpcionesService } from '../../../componentes/form-input-opciones/form-input-opciones.service'
import {
  ConfigFormInputOpciones,
  ValorFormInputOpciones,
} from '../../../componentes/form-input-opciones/types'
import {
  ConfigFormInputTexto,
  ValorFormInputTexto,
} from '../../../componentes/form-input-texto/types'
import { FormInputTextoService } from '../../../componentes/form-input-texto/form-input-texto.service'
import { PlantillasService } from '../../../../core/external-services/plantillas/plantillas.service'
import {
  armarIdDocumentoExterno,
  desarmarIdDocumentoExterno,
  esReferenciaExterna,
} from '../../../componentes/referencia-externa/utilitarios'
import {
  ReferenciaValorType,
  RefItemType,
} from '../../../componentes/referencia/types'
import { AsuntoValorType } from '../../../componentes/asunto/types'
import { ClasificacionValorType } from '../../../componentes/clasificacion/types'
import { ReferenciaExternaValorType } from '../../../componentes/referencia-externa/types'
import { FileService } from '../../../../common/lib/file.service'
import { Documento } from '../entity'
import { ContenidoHtmlService } from '../../../componentes/contenido-html/contenido-html.service'
import { ContenidoHTMLConfig } from '../../../componentes/contenido-html/types'
import { OrigenUploadFile } from '../../../storage/dto/subir-archivos.dto'
import { IdRolEnum } from '../../../../core/authorization/rol.enum'

@Injectable()
export class ComponentesDocumentoService extends BaseService {
  constructor(
    @Inject(ParticipanteDocRepository)
    private participanteDocRepositorio: ParticipanteDocRepository,
    @Inject(DocumentoRepository)
    private documentoRepositorio: DocumentoRepository,
    @Inject(DatoDocumentoRepository)
    private datoDocumentoRepositorio: DatoDocumentoRepository,
    @Inject(ArchivoGeneradoRepository)
    private archivoGeneradoRepositorio: ArchivoGeneradoRepository,
    @Inject(ReferenciaDocRepository)
    private referenciaDocRepositorio: ReferenciaDocRepository,
    @Inject(ReferenciaDocExternoRepository)
    private referenciaDocExternoRepositorio: ReferenciaDocExternoRepository,
    private usuarioExtendidoServicio: UsuarioExtendidoService,
    private gestorCiteServicio: GestorCiteService,
    private plantillaServicio: PlantillaService,
    private destinatarioService: DestinatarioService,
    private documentoMasivoServicio: DocumentoMasivoService,
    private respuestaCiudadanoServicio: RespuestaCiudadanoService,
    private derivacionAutomaticaServicio: DerivacionAutomaticaService,
    private flujoAprobacionServicio: FlujoAprobacionService,
    private verificarUsuarioCargoServicio: VerificarUsuarioCargoService,
    private archivoAdjuntoServicio: ArchivoAdjuntoService,
    private clasificacionServicio: ClasificacionService,
    private compCiteServicio: CompCiteService,
    private textoHtmlServicio: TextoHtmlService,
    private formInputFechaServicio: FormInputFechaService,
    private formInputListaServicio: FormInputListaService,
    private formInputOpcionesServicio: FormInputOpcionesService,
    private formInputTextoServicio: FormInputTextoService,
    private plantillasServicio: PlantillasService,
    private contenidoHtmlServicio: ContenidoHtmlService
  ) {
    super()
  }

  verificarParticipacionUsuarioAuditoriaFlujoAprobacion(
    plantilla: DatosPlantillaDocumentoDto,
    datos: {
      valores: Record<string, string | number | boolean | object>
    },
    idTipoParticipanteAuditoria: string,
    usuarioAuditoria: string
  ) {
    // EL USUARIO AUDITORIA AL CREAR EL DOCUMENTO SI O SI DEBE FORMAR PARTE DE UN FLUJO DE APROBACIÓN
    const compFlujoAprobacionInvisible = plantilla.componentes.find(
      (comp) =>
        comp.componente.etiqueta ===
          EtiquetaComponente.flujoAprobacionInvisible && comp.componente.unico
    )

    let valorFlujoAprobacionDato: ValorFlujoAprobacionInvisible | undefined =
      undefined

    if (compFlujoAprobacionInvisible) {
      valorFlujoAprobacionDato = datos.valores[
        `${compFlujoAprobacionInvisible.componente.etiqueta}_${compFlujoAprobacionInvisible.posicion}`
      ] as ValorFlujoAprobacionInvisible
    } else {
      const compFlujoAprobacion = plantilla.componentes.find(
        (comp) =>
          comp.componente.etiqueta === EtiquetaComponente.flujoAprobacion &&
          comp.componente.unico
      )
      if (!compFlujoAprobacion) {
        throw new PreconditionFailedException(
          'No se encontró ningún componente de flujo de aprobación en la plantilla.'
        )
      }
      valorFlujoAprobacionDato = datos.valores[
        `${compFlujoAprobacion.componente.etiqueta}_${compFlujoAprobacion.posicion}`
      ] as ValorFlujoAprobacionInvisible
    }

    const participantesDe = valorFlujoAprobacionDato?.de

    if (!participantesDe || participantesDe.length === 0) {
      throw new PreconditionFailedException(
        `Debe existir participantes en el campo DE para flujo de aprobación ${compFlujoAprobacionInvisible ? 'invisible' : ''}.`
      )
    }

    const participanteAuditoria = participantesDe.find(
      (part) =>
        part.idUsuario === usuarioAuditoria &&
        part.tipo === ParamTipoParticipanteHR.CARGO &&
        part.idTipo === idTipoParticipanteAuditoria
    )

    if (!participanteAuditoria) {
      throw new PreconditionFailedException(
        `El usuario actual debe formar parte del flujo de aprobación ${compFlujoAprobacionInvisible ? 'invisible' : ''} en el campo DE.`
      )
    }
  }

  /**
   * Generamos los datos iniciales con base en la plantilla seleccionada al momento de crear un documento
   */
  async armarDatosInicialesDocumentoPlantilla(
    componentes: ComponentesDatosInicialesPlantillaType[],
    datosHojaRuta: HojaRutaDetalleDocumento | null,
    participanteSeleccionado: DatosParticipanteType,
    usuarioAuditoria: string
  ) {
    const compFlujoAprob = componentes.find(
      (componente) =>
        componente.etiqueta === EtiquetaComponente.flujoAprobacion ||
        componente.etiqueta === EtiquetaComponente.flujoAprobacionInvisible
    )
    let valorPorDefectoDe: DestinatarioDerivacionDto[] = []
    if (compFlujoAprob) {
      valorPorDefectoDe = await this.armarValorInicialDe(
        participanteSeleccionado,
        usuarioAuditoria
      )
    }

    const valoresIniciales = {}

    for (const componente of componentes) {
      switch (componente.etiqueta) {
        case EtiquetaComponente.cite:
          valoresIniciales[`${componente.etiqueta}_${componente.posicion}`] =
            this.compCiteServicio.armarCite({
              cite: componente.config['cite']
                ? VALOR_CITE_DOCUMENTO
                : undefined,
              hojaRuta: componente.config['hojaRuta']
                ? datosHojaRuta?.cite
                : VALOR_CITE_HOJA_RUTA,
              fecha: componente.config['fecha'] ? VALOR_FECHA : undefined,
              codigo: componente.config['codigo'] ? VALOR_CODIGO : undefined,
            })
          break
        case EtiquetaComponente.clasificacion:
          valoresIniciales[`${componente.etiqueta}_${componente.posicion}`] = {
            item: null,
          }
          break
        case EtiquetaComponente.asunto:
          valoresIniciales[`${componente.etiqueta}_${componente.posicion}`] = ''
          break
        case EtiquetaComponente.referencia:
          valoresIniciales[`${componente.etiqueta}_${componente.posicion}`] = {
            items: [],
          }
          break
        case EtiquetaComponente.referenciaExterna:
          valoresIniciales[`${componente.etiqueta}_${componente.posicion}`] = {
            items: [],
          }
          break
        case EtiquetaComponente.flujoAprobacion:
        case EtiquetaComponente.flujoAprobacionInvisible:
          valoresIniciales[`${componente.etiqueta}_${componente.posicion}`] = {
            de: valorPorDefectoDe,
            para: [],
            via: [],
          }
          break
        case EtiquetaComponente.derivacionAutomatica:
          if (!datosHojaRuta?.estaConParticipante) {
            continue
          }
          valoresIniciales[`${componente.etiqueta}_${componente.posicion}`] = {
            derivarA: [],
            derivacionAutomatica: false,
          } as ValorDerivacionAutomatica
          break
        case EtiquetaComponente.contenidoHTML:
          valoresIniciales[`${componente.etiqueta}_${componente.posicion}`] = ''
          break
        case EtiquetaComponente.archivoAdjunto:
          valoresIniciales[`${componente.etiqueta}_${componente.posicion}`] = {
            archivos: [],
          }
          break
        case EtiquetaComponente.conCopiaArchivo: {
          const usuario =
            await this.usuarioExtendidoServicio.buscarUsuarioInternoPorId(
              usuarioAuditoria
            )
          if (!usuario) {
            throw new PreconditionFailedException(Messages.USER_NOT_FOUND)
          }
          valoresIniciales[`${componente.etiqueta}_${componente.posicion}`] = {
            mosca: UtilService.generarMoscaPersona(usuario.persona),
          }
          break
        }
        case EtiquetaComponente.textoHTML: {
          const compConfig = componente.config as TextoHTMLConfig
          valoresIniciales[`${componente.etiqueta}_${componente.posicion}`] =
            compConfig.texto
          break
        }
        case EtiquetaComponente.listaContactos:
          valoresIniciales[`${componente.etiqueta}_${componente.posicion}`] = {
            items: [],
          }
          break
        case EtiquetaComponente.anulacionDocumento:
          valoresIniciales[`${componente.etiqueta}_${componente.posicion}`] = {
            items: [],
          }
          break
        case EtiquetaComponente.documentoMasivo:
          valoresIniciales[`${componente.etiqueta}_${componente.posicion}`] = {
            de: [],
            para: [],
            via: [],
          }
          break
        case EtiquetaComponente.respuestaCiudadano:
          valoresIniciales[`${componente.etiqueta}_${componente.posicion}`] = {
            items: [],
            responderCiudadano: componente.config['responderCiudadano'],
          }
          break
        default:
          break
      }
    }

    return valoresIniciales
  }

  /**
   * Generamos él cite del documento y actualizamos su valor generando el documento en pdf.
   * @param documento {object} Datos del documento
   * @param citeHojaRuta {string} Cite de la hoja de ruta
   * @param documentoAsociar {TipoCreacionDocumento} Tipo de creación del documento: si se está asociando a una hoja de ruta o se está creando en una nueva
   * @param participantePropietario {object} Participante propietario
   * @param usuarioAuditoria {string} Usuario auditoría
   * @param transaction
   * */
  async actualizarCompCiteDocumento(
    documento: {
      id: string
      plantilla: DatosPlantillaDocumentoDto
      idOrganismo?: string
      estado: EstadoDocumento
      resumen: ResumenJSON
      idRegional: string | undefined
    },
    citeHojaRuta: string,
    documentoAsociar: TipoCreacionDocumento,
    participantePropietario: {
      idUsuarioPropietario: string
      idTipo: string
      tipoParticipate: ParamTipoParticipanteHR
      nombreTipo: string
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    // GENERAMOS CITE PARA EL DOCUMENTO
    const { idCite, codigo, nuevoCite, fecha } =
      await this.gestorCiteServicio.generarCiteDocumento(
        documento.id,
        {
          idRegional: documento.idRegional,
          idOrganismo: documento.idOrganismo,
          siglaPlantilla: documento.plantilla.sigla,
        },
        usuarioAuditoria,
        transaction
      )

    const valorCite: ValorCiteDto = {
      hojaRuta: citeHojaRuta,
      cite: nuevoCite,
      fecha: `${fecha}`,
      codigo: codigo,
    }

    await this.documentoRepositorio.actualizar(
      documento.id,
      {
        idCite,
        estado: documento.estado,
        resumen: { ...documento.resumen, compCite: valorCite },
        codigoVerificacion: valorCite.codigo,
      },
      usuarioAuditoria,
      transaction
    )

    const datosDocumento =
      await this.datoDocumentoRepositorio.buscarDatosPorIdDocumento(
        documento.id,
        transaction
      )

    // OBTENEMOS EL COMPONENTE DE CITE (ÚNICO)
    const componenteCite = documento.plantilla.componentes.find(
      (comp) => comp.componente.etiqueta === EtiquetaComponente.cite
    )

    const valorActualizar = datosDocumento.find(
      (item) =>
        item.clave ===
        `${componenteCite?.componente.etiqueta}_${componenteCite?.posicion}`
    )

    if (valorActualizar) {
      await this.datoDocumentoRepositorio.actualizar(
        valorActualizar.id,
        {
          valor: { tipo: 'object', valor: valorCite },
        },
        usuarioAuditoria,
        transaction
      )
    }

    const documentoActualizado =
      await this.documentoRepositorio.buscarDocumentoPorIdConComponentes(
        documento.id,
        transaction
      )

    if (!documentoActualizado) {
      throw new PreconditionFailedException(Messages.DOCUMENTO_NOT_FOUND)
    }

    // GENERAMOS LA PLANTILLA DEL DOCUMENTO CON EL NUEVO CITE
    const { valores } = await this.armarDatosDocumento(
      documentoActualizado.datos.reduce((nuevoValor, dato) => {
        nuevoValor[dato.clave] = dato.valor.valor
        return nuevoValor
      }, {}),
      undefined,
      documento.id,
      documentoActualizado.plantillaDoc.datosPlantilla,
      {
        id: documentoActualizado.hojaRutaDoc?.hojaRuta.id,
        estado: documentoActualizado.hojaRutaDoc?.hojaRuta
          .estado as EstadoHojaRuta,
        origen: documentoActualizado.hojaRutaDoc?.hojaRuta?.origen,
        compCite: valorCite,
      },
      false,
      documentoAsociar,
      participantePropietario,
      usuarioAuditoria,
      transaction
    )

    await this.generarDocumentoPlantilla(
      {
        idDocumento: documento.id,
        plantilla: documentoActualizado.plantillaDoc.datosPlantilla,
        valores: valores,
        documentoTieneCite: true,
      },
      false,
      usuarioAuditoria,
      transaction
    )
  }

  /**
   * Obtenemos los archivos adjuntos del documento
   * @param idDocumento
   * @param plantillaDocumento
   * @param datosDocumento
   */
  obtenerArchivosAdjuntos(
    idDocumento: string,
    plantillaDocumento: DatosPlantillaDocumentoDto,
    datosDocumento: Array<{ id: string; clave: string; valor: DatoJSON }>
  ) {
    const compArchAdjuntos = plantillaDocumento.componentes.find((comp) => {
      return comp.componente.etiqueta === EtiquetaComponente.archivoAdjunto
    })

    const archivosAdjuntos: ArchivoAdjuntoDocumentoInfo[] = []
    if (compArchAdjuntos) {
      datosDocumento
        .find((dato) => {
          return (
            dato.clave ===
            `${compArchAdjuntos.componente.etiqueta}_${compArchAdjuntos.posicion}`
          )
        })
        ?.valor.valor['archivos'].map((archivo) => {
          archivosAdjuntos.push({
            id: archivo.id,
            nombre: archivo.nombreOriginal,
            nombreUUID: archivo.nombreUUID,
            url: `${process.env.URL_BACKEND}documentos/adjunto/${archivo.nombreUUID}`,
            idDocumento: idDocumento,
          })
        })
    }

    return archivosAdjuntos
  }

  /**
   * Verificamos que el item de la lista de contactos exista en la base de datos
   * @param listaContactos {ItemListaContactosType[]} Lista destinatarios
   * @returns {ItemListaContactosType[]} Lista de destinatarios verificados
   */
  private async verificarListaContactos(
    listaContactos: ItemListaContactosType[]
  ) {
    const listaUsuariosVerificada: ItemListaContactosType[] = []
    for (const item of listaContactos) {
      const usuario = await this.destinatarioService.buscarPorId(item.id)
      if (!usuario || usuario.estado !== UsuarioEstado.ACTIVE) {
        throw new PreconditionFailedException(
          `El usuario ${item.nombre} no existe o no contiene un estado valido.`
        )
      }
      listaUsuariosVerificada.push({
        id: item.id,
        nombre: item.nombre,
        nombreEntidad: item.nombreEntidad,
        cargo: item.cargo,
        direccion: item.direccion,
        idEntidadGobBo: item.idEntidadGobBo,
      })
    }

    return listaUsuariosVerificada
  }

  // #region COMPONENTE FLUJO APROBACIÓN
  /**
   * Realizamos las validaciones correspondientes a los participantes del flujo de aprobación
   * @param valores {DestinatarioDerivacionDto[]} Valores del flujo de aprobación
   * @param documento { Object } Datos del documento
   * @param idCargoParticipantePropietario {string | undefined} Id del cargo del participante propietario
   * @param usuarioAuditoria {string} Usuario auditoria
   * @param transaction {EntityManager} Transacción
   */
  async crearActualizarFlujoDeAprobacion(
    valores: DatoDto[],
    documento: { idDocumento: string; nroCiclo: number },
    idCargoParticipantePropietario: string | undefined,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    let valorFlujoAprobacion: ValorFlujoAprobacionInvisible | null = null

    const valorFlujoAprobInvisible = valores
      .filter(
        (item) => item.etiqueta === EtiquetaComponente.flujoAprobacionInvisible
      )
      .pop()

    const valorFlujoAprob = valores
      .filter((item) => item.etiqueta === EtiquetaComponente.flujoAprobacion)
      .pop()

    if (valorFlujoAprobInvisible) {
      valorFlujoAprobacion = valorFlujoAprobInvisible.valor
        .valor as ValorFlujoAprobacionInvisible
    } else if (valorFlujoAprob) {
      valorFlujoAprobacion = valorFlujoAprob.valor
        .valor as ValorFlujoAprobacionInvisible
    }

    if (!valorFlujoAprobacion) {
      return
    }
    const participantes: {
      tipoParticipacion: ParamTipoParticipacionDoc
      ordenParticipacion: number
      idUsuario: string
      idCargo?: string | null
      participanteInterino?: boolean
    }[] = []

    if (valorFlujoAprobacion.de && valorFlujoAprobacion.de?.length > 0) {
      await this.verificarUsuarioCargoServicio.verificarParticipantesDocumentoUsuariosCargo(
        valorFlujoAprobacion.de.map((item) => ({
          idTipo: item.idTipo,
          tipo: item.tipo,
          titulo: item.titulo || '',
          idUsuario: item.idUsuario,
          nombre: item.nombre,
        })),
        transaction
      )

      // BUSCAMOS AL PROPIETARIO DEL DOCUMENTO
      const participantePropietario = valorFlujoAprobacion.de.find(
        (part) =>
          part.idUsuario === usuarioAuditoria &&
          part.idTipo === idCargoParticipantePropietario
      )

      if (participantePropietario) {
        const partConCargo =
          participantePropietario.tipo === ParamTipoParticipanteHR.CARGO
        participantes.push({
          tipoParticipacion: ParamTipoParticipacionDoc.DE,
          ordenParticipacion: 1,
          idUsuario: participantePropietario.idUsuario,
          idCargo: partConCargo ? participantePropietario.idTipo : null,
          participanteInterino: partConCargo
            ? participantePropietario.cargoInterino
            : undefined,
        })
      }

      const participantesSinPropietario = valorFlujoAprobacion.de?.filter(
        (part) =>
          part.idUsuario !== usuarioAuditoria &&
          part.idTipo !== idCargoParticipantePropietario
      )

      if (participantesSinPropietario?.length > 0) {
        for (const [index, part] of participantesSinPropietario.entries()) {
          const partConCargo = part.tipo === ParamTipoParticipanteHR.CARGO
          participantes.push({
            tipoParticipacion: ParamTipoParticipacionDoc.DE,
            ordenParticipacion: index + 2,
            idUsuario: part.idUsuario,
            idCargo: partConCargo ? part.idTipo : null,
            participanteInterino: partConCargo ? part.cargoInterino : undefined,
          })
        }
      }
    }

    if (valorFlujoAprobacion.via && valorFlujoAprobacion.via?.length > 0) {
      await this.verificarUsuarioCargoServicio.verificarParticipantesDocumentoUsuariosCargo(
        valorFlujoAprobacion.via.map((item) => ({
          idTipo: item.idTipo,
          tipo: item.tipo,
          titulo: item.titulo || '',
          idUsuario: item.idUsuario,
          nombre: item.nombre,
        })),
        transaction
      )
      const valorGuardarVia = valorFlujoAprobacion.via?.reverse()
      for (const [index, part] of valorGuardarVia.entries()) {
        const partConCargo = part.tipo === ParamTipoParticipanteHR.CARGO
        participantes.push({
          tipoParticipacion: ParamTipoParticipacionDoc.VIA,
          ordenParticipacion: index + 1,
          idUsuario: part.idUsuario,
          idCargo: partConCargo ? part.idTipo : null,
          participanteInterino: partConCargo ? part.cargoInterino : undefined,
        })
      }
    }

    if (valorFlujoAprobacion.para && valorFlujoAprobacion.para?.length > 0) {
      await this.verificarUsuarioCargoServicio.verificarParticipantesDocumentoUsuariosCargo(
        valorFlujoAprobacion.para.map((item) => ({
          idTipo: item.idTipo,
          tipo: item.tipo,
          titulo: item.titulo || '',
          idUsuario: item.idUsuario,
          nombre: item.nombre,
        })),
        transaction
      )
      const valorParaGuardar = valorFlujoAprobacion.para?.reverse()

      for (const [index, part] of valorParaGuardar.entries()) {
        const partConCargo = part.tipo === ParamTipoParticipanteHR.CARGO
        participantes.push({
          tipoParticipacion: ParamTipoParticipacionDoc.PARA,
          ordenParticipacion: index + 1,
          idUsuario: part.idUsuario,
          idCargo: partConCargo ? part.idTipo : null,
          participanteInterino: partConCargo ? part.cargoInterino : undefined,
        })
      }
    }

    // verificamos que no existan usuarios repetidos en el flujo
    const participantesRepetidos = participantes.filter(
      (part, index, self) =>
        index !==
        self.findIndex(
          (t) =>
            t.idUsuario === part.idUsuario ||
            (part.tipoParticipacion === t.tipoParticipacion &&
              part.idCargo === t.idCargo)
        )
    )

    if (participantesRepetidos.length > 0) {
      throw new PreconditionFailedException(
        Messages.PARTICIPANTES_FLUJO_REPEATED
      )
    }

    await this.verificarParticipantesCrearActualizar(
      documento,
      participantes,
      usuarioAuditoria,
      transaction
    )
  }

  /**
   * Registramos o actualizamos a los participantes del flujo de aprobación
   * @param documento {object} Datos del documento
   * @param participantes
   * @param usuarioAuditoria
   * @param transaction
   * @private
   */
  private async verificarParticipantesCrearActualizar(
    documento: {
      idDocumento: string
      nroCiclo: number
    },
    participantes: {
      tipoParticipacion: ParamTipoParticipacionDoc
      ordenParticipacion: number
      idUsuario: string
      idCargo?: string | null
      participanteInterino?: boolean
    }[],
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const participantesActuales =
      await this.participanteDocRepositorio.listarParticipantesPorDocumento(
        documento.idDocumento,
        documento.nroCiclo,
        undefined,
        transaction
      )

    const participantesSinPropietario = participantesActuales?.filter(
      (item) =>
        item.tipoParticipacion !== ParamTipoParticipacionDoc.PROPIETARIO &&
        item.tipoParticipacion !== ParamTipoParticipacionDoc.PARA_ASOCIACION
    )

    // VERIFICAMOS QUE PARTICIPANTES SOLO CAMBIARON DE ORDEN O SE VOLVIERON A AGREGAR AL FLUJO
    const participantesActualizar = participantes.filter((part) => {
      const matchUsuario = participantesSinPropietario.find(
        (item) =>
          item.idUsuario === part.idUsuario && item.idCargo === part.idCargo
      )

      if (matchUsuario) {
        const ordenParticipacion = this.calcularValorOrdenParticipacion(
          part.tipoParticipacion,
          part.ordenParticipacion
        )
        if (
          matchUsuario.tipoParticipacion !== part.tipoParticipacion ||
          matchUsuario.ordenParticipacion !== ordenParticipacion ||
          matchUsuario.estado !== EstadoParticipanteDoc.ACTIVO
        ) {
          return part
        }
      }
    })

    if (participantesActualizar.length > 0) {
      for (const part of participantesActualizar) {
        const participante = participantesSinPropietario.find(
          (item) =>
            item.idUsuario === part.idUsuario && item.idCargo === part.idCargo
        )
        if (participante) {
          await this.participanteDocRepositorio.actualizarParticipanteDoc(
            participante.id,
            {
              ordenParticipacion: part.ordenParticipacion,
              tipoParticipacion: part.tipoParticipacion,
              estado: EstadoParticipanteDoc.ACTIVO,
            },
            usuarioAuditoria,
            transaction
          )
        }
      }
    }

    // PARTICIPANTES QUE YA NO FORMAN PARTE DEL FLUJO
    const participantesEliminar = participantesSinPropietario.filter((part) => {
      return !participantes.some(
        (item) =>
          item.tipoParticipacion === part.tipoParticipacion &&
          item.idUsuario === part.idUsuario &&
          item.idCargo === part.idCargo
      )
    })

    if (participantesEliminar.length > 0) {
      for (const part of participantesEliminar) {
        await this.participanteDocRepositorio.eliminarParticipanteDoc(
          documento.idDocumento,
          part.idUsuario,
          part.idCargo,
          part.tipoParticipacion,
          usuarioAuditoria,
          transaction
        )
      }
    }

    const participantesNuevos = participantes.filter((part) => {
      return !participantesSinPropietario.find(
        (item) =>
          item.tipoParticipacion === part.tipoParticipacion &&
          item.idUsuario === part.idUsuario &&
          item.idCargo === part.idCargo
      )
    })

    // // VERIFICAMOS QUE PARTICIPANTES SON NUEVOS
    const participantesNuevosFiltrados = participantesNuevos.filter((part) => {
      return !participantesActualizar.some(
        (item) =>
          item.tipoParticipacion === part.tipoParticipacion &&
          item.idUsuario === part.idUsuario &&
          item.idCargo === part.idCargo
      )
    })

    if (participantesNuevosFiltrados.length > 0) {
      // CREAMOS EL REGISTRO DE TODOS LOS PARTICIPANTES
      for (const part of participantesNuevosFiltrados) {
        await this.participanteDocRepositorio.crear(
          {
            tipoParticipacion: part.tipoParticipacion,
            ordenParticipacion: part.ordenParticipacion,
            idUsuario: part.idUsuario,
            idCargo: part.idCargo,
            participanteInterino: part.participanteInterino,
            idDocumento: documento.idDocumento,
            bandeja: ParamBandeja.DOCUMENTOS_PENDIENTES,
          },
          usuarioAuditoria,
          transaction
        )
      }
    }
  }

  private calcularValorOrdenParticipacion(
    tipoParticipacion: ParamTipoParticipacionDoc,
    ordenParticipacion: number
  ) {
    const ValoresParticip = {
      [ParamTipoParticipacionDoc.DE]: 1000,
      [ParamTipoParticipacionDoc.VIA]: 2000,
      [ParamTipoParticipacionDoc.PARA]: 3000,
      [ParamTipoParticipacionDoc.PARA_ASOCIACION]: 4000,
    }
    return ValoresParticip[tipoParticipacion]
      ? ValoresParticip[tipoParticipacion] + ordenParticipacion
      : 0
  }
  // #endregion

  /**
   * Creamos los valores iniciales del flujo de derivación para el campo DE con los cargos que tenga el usuario auditoria
   */
  private async armarValorInicialDe(
    participanteSeleccionado: DatosParticipanteType,
    usuarioAuditoria: string
  ) {
    if (participanteSeleccionado.tipo === ParamTipoParticipanteHR.CARGO) {
      const usuario =
        await this.usuarioExtendidoServicio.buscarUsuarioInternoPorId(
          usuarioAuditoria
        )

      if (!usuario) {
        throw new PreconditionFailedException(
          'No sé puede crear el documento debido a que el usuario no existe o no contiene un estado valido'
        )
      }

      const cargosActivos = usuario.usuarioCargo.filter((cargo) => {
        if (cargo.fechaFinalizacion) {
          return (
            cargo.estado === UsuarioCargoEstado.ACTIVO &&
            participanteSeleccionado.idTipo === cargo.cargo.id &&
            dayjs(cargo.fechaFinalizacion).isAfter(dayjs())
          )
        }
        return (
          cargo.estado === UsuarioCargoEstado.ACTIVO &&
          participanteSeleccionado.idTipo === cargo.cargo.id
        )
      })

      const valores: DestinatarioDerivacionDto[] = cargosActivos.map(
        (item) => ({
          idTipo: item.cargo?.id,
          nombre: UtilService.armarNombreCompleto(usuario.persona),
          titulo: item.cargo?.nombre,
          tipo: participanteSeleccionado.tipo,
          idUsuario: usuario.id,
          cargoInterino:
            item.tipoAsignacion === ParamTipoAsignacionCargo.INTERINO,
        })
      )

      return valores
    }
    return []
  }

  private async guardarArchivoGenerado(
    datos: {
      nombreFisico: string
      idDocumento: string
      hashArchivo: string
    },
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    return await this.archivoGeneradoRepositorio.crear(
      datos,
      usuarioAuditoria,
      transaction
    )
  }

  private async GuardarTamanioArchivoGenerado(
    idDocumento: string,
    datos: Partial<Documento>,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    return await this.documentoRepositorio.actualizar(
      idDocumento,
      datos,
      usuarioAuditoria,
      transaction
    )
  }

  private async crearActualizarReferenciaDocumento(
    idDocumento: string | null,
    referencias: Array<RefItemType>,
    usuarioAuditoria: string,
    transaction: EntityManager
  ): Promise<RefItemType[]> {
    const referenciasRepetidas = referencias.filter((item) => {
      const repetidos = referencias.filter(
        (ref) => ref.idDocumento === item.idDocumento
      )
      if (repetidos.length > 1) {
        return item
      }
    })

    if (referenciasRepetidas.length > 0 && referencias.length > 1) {
      throw new PreconditionFailedException(Messages.REFERENCIAS_DOC_REPEATED)
    }

    const referenciasContrastadas: RefItemType[] = []
    for (const referencia of referencias) {
      const refDoc = await this.documentoRepositorio.buscarDocumentoPorId(
        referencia.idDocumento,
        transaction
      )
      if (!refDoc) {
        throw new PreconditionFailedException(
          'El documento que desea referenciar no existe o no contiene un estado valido.'
        )
      }
      referenciasContrastadas.push({
        idDocumento: refDoc.id,
        cite: refDoc.resumen.compCite?.cite || '',
        asunto: refDoc.resumen.asunto,
      })
    }

    if (!idDocumento) {
      return referenciasContrastadas
    }

    const referenciasExisten =
      await this.referenciaDocRepositorio.listarReferenciasDocumento(
        idDocumento,
        transaction
      )

    const referenciasEliminadas = referenciasExisten.filter(
      (item) =>
        !referenciasContrastadas.find(
          (ref) => ref.idDocumento === item.documentoReferencia.id
        )
    )

    const referenciasNuevas = referenciasContrastadas.filter(
      (item) =>
        !referenciasExisten.find(
          (ref) => ref.documentoReferencia.id === item.idDocumento
        )
    )

    const referenciasValidadas: RefItemType[] = []

    for (const referencia of referenciasContrastadas) {
      const refEnNuevas = referenciasNuevas.some(
        (r) => r.idDocumento === referencia.idDocumento
      )
      if (refEnNuevas) continue
      const refDoc = referenciasExisten.find(
        (r) => r.documentoReferencia.id === referencia.idDocumento
      )
      if (!refDoc) continue
      referenciasValidadas.push({
        idDocumento: refDoc.documentoReferencia.id,
        cite: refDoc.documentoReferencia.resumen.compCite?.cite || '',
        asunto: refDoc.documentoReferencia.resumen.asunto,
      })
    }

    // agregar asunto y cite de las existentes (de las que no hubo cambios)
    for (const referencia of referenciasNuevas) {
      const refAntiguaExiste = referenciasExisten.find(
        (item) => item.idDocumentoReferencia === referencia.idDocumento
      )

      if (refAntiguaExiste) {
        referenciasValidadas.push({
          idDocumento: refAntiguaExiste.documentoReferencia.id,
          cite:
            refAntiguaExiste.documentoReferencia.resumen.compCite?.cite || '',
          asunto: refAntiguaExiste.documentoReferencia.resumen.asunto,
        })
        continue
      }

      await this.referenciaDocRepositorio.crearReferenciaDoc(
        idDocumento,
        referencia.idDocumento,
        usuarioAuditoria,
        transaction
      )
      referenciasValidadas.push({
        idDocumento: referencia.idDocumento,
        cite: referencia.cite,
        asunto: referencia.asunto,
      })
    }

    for (const referencia of referenciasEliminadas) {
      await this.referenciaDocRepositorio.eliminarReferenciaDoc(
        idDocumento,
        referencia.documentoReferencia.id,
        transaction
      )
    }

    return referenciasValidadas
  }

  /**
   * 1. Verifica que las referencias sean válidas
   * 2. Adicionalmente, agrega y/o elimina registros a la tabla referencias_doc_externo
   * 3. Finalmente, devuelve un array de Referencias para guardarlos en (datos_documento)
   * @param idDocumento
   * @param referencias
   * @param usuarioAuditoria
   * @param transaction
   * @returns
   */
  private async crearActualizarReferenciaDocumentoExterno(
    idDocumento: string | null,
    referencias: Array<RefItemType>,
    usuarioAuditoria: string,
    transaction: EntityManager
  ): Promise<RefItemType[]> {
    const referenciasRepetidas = referencias.filter((item) => {
      const repetidos = referencias.filter(
        (ref) => ref.idDocumento === item.idDocumento
      )
      if (repetidos.length > 1) {
        return item
      }
    })

    if (referenciasRepetidas.length > 0 && referencias.length > 1) {
      throw new PreconditionFailedException(Messages.REFERENCIAS_DOC_REPEATED)
    }

    const referenciasExisten = idDocumento
      ? await this.referenciaDocExternoRepositorio.listarReferenciasDocumento(
          idDocumento,
          transaction
        )
      : []

    const referenciasEliminadas = referenciasExisten.filter(
      (item) =>
        !referencias.find(
          (ref) =>
            ref.idDocumento ===
            armarIdDocumentoExterno(item.idDocumentoExterno, item.sistema)
        )
    )

    const referenciasNuevas = referencias.filter(
      (item) =>
        !referenciasExisten.find(
          (ref) =>
            armarIdDocumentoExterno(ref.idDocumentoExterno, ref.sistema) ===
            item.idDocumento
        )
    )

    const referenciasValidadas: RefItemType[] = []

    for (const referencia of referencias) {
      const refEnNuevas = referenciasNuevas.some(
        (r) => r.idDocumento === referencia.idDocumento
      )
      if (refEnNuevas) continue
      const refDoc = referenciasExisten.find(
        (r) =>
          armarIdDocumentoExterno(r.idDocumentoExterno, r.sistema) ===
          referencia.idDocumento
      )
      if (!refDoc) continue
      referenciasValidadas.push({
        idDocumento: armarIdDocumentoExterno(
          refDoc.idDocumentoExterno,
          refDoc.sistema
        ),
        cite: refDoc.citeDocumentoExterno,
        asunto: refDoc.asuntoDocumentoExterno,
      })
    }

    for (const referencia of referenciasNuevas) {
      // Verifica el tipo de sistema externo
      const { sistema } = desarmarIdDocumentoExterno(referencia.idDocumento)

      // verificar si el documento existe en PLANTILLAS
      const documentoReferenciar =
        sistema === SistemasExternosEnum.PLANTILLAS
          ? await this.plantillasServicio.buscarDocumento({
              cite: referencia.cite,
            })
          : null

      if (!documentoReferenciar) {
        throw new PreconditionFailedException(
          'El documento que desea referenciar no existe o no contiene un estado valido.'
        )
      }

      const refAntiguaExiste = referenciasExisten.find(
        (item) =>
          armarIdDocumentoExterno(item.idDocumentoExterno, item.sistema) ===
          referencia.idDocumento
      )

      if (refAntiguaExiste) {
        referenciasValidadas.push({
          idDocumento: armarIdDocumentoExterno(
            refAntiguaExiste.idDocumentoExterno,
            refAntiguaExiste.sistema
          ),
          cite: refAntiguaExiste.citeDocumentoExterno,
          asunto: refAntiguaExiste.asuntoDocumentoExterno,
        })
        continue
      }

      if (idDocumento) {
        await this.referenciaDocExternoRepositorio.crearReferencia(
          idDocumento,
          {
            id: documentoReferenciar.id,
            cite: documentoReferenciar.cite,
            fecha: dayjs(documentoReferenciar.fecha, 'DD/MM/YYYY').toDate(),
            asunto: documentoReferenciar.asunto,
            sistema: sistema,
          },
          usuarioAuditoria,
          transaction
        )
      }
      referenciasValidadas.push({
        idDocumento: armarIdDocumentoExterno(documentoReferenciar.id, sistema),
        cite: documentoReferenciar.cite,
        asunto: documentoReferenciar.asunto,
      })
    }

    if (referenciasEliminadas.length > 0 && idDocumento) {
      for (const referencia of referenciasEliminadas) {
        await this.referenciaDocExternoRepositorio.eliminarReferenciaDoc(
          idDocumento,
          referencia.idDocumentoExterno,
          transaction
        )
      }
    }

    return referenciasValidadas
  }

  async procesarArchivosAdjuntos(
    archivosNuevos: ProcesarArchivoType[],
    archivosEliminar: ProcesarArchivoType[]
  ) {
    return await this.archivoAdjuntoServicio.procesarArchivosAdjuntos(
      archivosNuevos,
      archivosEliminar
    )
  }

  async procesarImagenesHTML(
    imagenesNuevas: string[],
    imagenesEliminar: string[]
  ) {
    return await this.contenidoHtmlServicio.procesarImagenesHTML(
      imagenesEliminar,
      imagenesNuevas
    )
  }

  // #region GENERAR DATOS DOCUMENTOS (PDF)
  async generarDocumentoPlantilla(
    datos: {
      plantilla: DatosPlantillaDocumentoDto
      valores: { etiqueta: string; valor: any }[]
      idDocumento: string
      documentoTieneCite: boolean
    },
    marcaDeAgua: boolean,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    let nombreArchivoExistente: string | undefined = undefined

    const archivoGenerado =
      await this.archivoGeneradoRepositorio.buscarArchivoPorDocumento(
        datos.idDocumento,
        transaction
      )

    if (archivoGenerado) {
      nombreArchivoExistente = archivoGenerado?.nombreFisico
    }

    // EL DOCUMENTO GENERADO NO DEBERIA SOBRE-ESCRIBIRSE
    if (!archivoGenerado) {
      const documentosTemplatePath = marcaDeAgua
        ? path.resolve(STORAGE_NFS_PATH_TEMPORAL, 'documentos')
        : STORAGE_NFS_PATH_DOCUMENTOS
      const nombreArchivo = await this.plantillaServicio.generarPdfPlantilla(
        false,
        datos.plantilla,
        datos.valores.map((item, index) => ({
          clave: `${item.etiqueta}_${index}`,
          valor: item.valor,
        })),
        datos.documentoTieneCite,
        marcaDeAgua,
        marcaDeAgua ? `${datos.idDocumento}.pdf` : nombreArchivoExistente,
        documentosTemplatePath
      )

      // SI EL DOCUMENTO TIENE MARCA DE AGUA INDICA QUE NO ES DOCUMENTO OFICIAL
      if (!marcaDeAgua) {
        const pathDocumento = path.resolve(
          String(STORAGE_NFS_PATH_DOCUMENTOS),
          `${nombreArchivo}`
        )
        const documentoBase64 = await getFileBase64(pathDocumento)
        const hashDocumento = getHash256(documentoBase64)
        const fileStat = await FileService.stat(pathDocumento)
        await this.guardarArchivoGenerado(
          {
            nombreFisico: nombreArchivo as string,
            idDocumento: datos.idDocumento,
            hashArchivo: hashDocumento,
          },
          usuarioAuditoria,
          transaction
        )
        // Guardar el tamaño del archivo generado
        await this.GuardarTamanioArchivoGenerado(
          datos.idDocumento,
          {
            tamanioArchivoGenerado:
              fileStat && !isNaN(fileStat.size) ? fileStat.size : 0,
          },
          usuarioAuditoria,
          transaction
        )
      }
      return nombreArchivo
    }

    return nombreArchivoExistente
  }

  async armarDatosDocumento(
    datos: Record<string, string | number | boolean | object>,
    datosDocumentoAntiguos: { clave: string; valor: DatoJSON }[] | undefined,
    idDocumento: string | null,
    plantilla: DatosPlantillaDocumentoDto,
    hojaRuta: {
      id: string | null
      estado: EstadoHojaRuta
      compCite: ValorCiteDto | undefined
      origen: OrigenHojaRuta
    },
    verificarValoresRequeridos: boolean,
    origenCreacionDocumento: TipoCreacionDocumento,
    participantePropietario: {
      idUsuarioPropietario: string
      idTipo: string
      tipoParticipate: ParamTipoParticipanteHR
      nombreTipo: string | null
    },
    usuarioAuditoria: string,
    transaction: EntityManager,
    verificarValidacionAsunto?: boolean
  ) {
    const valores: DatoDto[] = []
    let derivacionAutomaticaConfigurada = false

    const archivosAdjuntosNuevos: ProcesarArchivoType[] = []
    const archivosAdjuntosEliminar: ProcesarArchivoType[] = []

    const imagenesHTMLNuevas: string[] = []
    const imagenesHTMLEliminar: string[] = []
    const imagenesHTMLEnTodoElDocumento: string[] = []

    for (const comp of plantilla.componentes) {
      if (comp.componente.etiqueta === EtiquetaComponente.cite) {
        valores.push({
          etiqueta: comp.componente.etiqueta,
          valor: {
            tipo: 'object',
            valor: this.compCiteServicio.armarCite(hojaRuta.compCite),
          },
        })
        continue
      }

      if (comp.componente.etiqueta === EtiquetaComponente.clasificacion) {
        const valorClasificacion =
          datos[`${comp.componente.etiqueta}_${comp.posicion}`]?.['item']
            ?.codigo

        if (
          verificarValoresRequeridos &&
          !valorClasificacion &&
          comp.config['requerido']
        ) {
          throw new PreconditionFailedException('La clasificación es requerida')
        }

        valores.push({
          etiqueta: comp.componente.etiqueta,
          valor: {
            tipo: 'object',
            valor: await this.clasificacionServicio.armarClasificacionDocumento(
              valorClasificacion,
              transaction
            ),
          },
        })
        continue
      }

      if (comp.componente.etiqueta === EtiquetaComponente.asunto) {
        const valorAsunto =
          datos[`${comp.componente.etiqueta}_${comp.posicion}`]
        if (verificarValoresRequeridos || verificarValidacionAsunto) {
          if (comp.config['requerido']) {
            if (
              !(valorAsunto as string) ||
              (valorAsunto as string).trim().length === 0
            ) {
              throw new PreconditionFailedException('El asunto es requerido')
            }

            if (/^\s*$/.test(valorAsunto as string)) {
              throw new PreconditionFailedException(
                'El asunto no puede estar compuesto solo de espacios'
              )
            }

            const longitudAsunto = (valorAsunto as string).length
            if (longitudAsunto < 3) {
              throw new PreconditionFailedException(
                'El asunto debe tener mínimo 3 caracteres'
              )
            }
            if (longitudAsunto >= 500) {
              throw new PreconditionFailedException(
                'El asunto debe tener máximo 500 caracteres'
              )
            }
          }
        }
      }

      if (comp.componente.etiqueta === EtiquetaComponente.referencia) {
        const valorComponente =
          datos[`${comp.componente.etiqueta}_${comp.posicion}`]

        if (!valorComponente && comp.config['requerido']) {
          throw new PreconditionFailedException(
            'Las referencias son requeridas.'
          )
        }

        if (!valorComponente) continue

        const valor = (valorComponente as ReferenciaValorType).items

        const valorVerificado: RefItemType[] = (
          await this.crearActualizarReferenciaDocumento(
            idDocumento,
            valor,
            usuarioAuditoria,
            transaction
          )
        ).sort((a, b) => a.cite.localeCompare(b.cite))

        valores.push({
          etiqueta: comp.componente.etiqueta,
          valor: {
            tipo: comp.componente.valorInicial.tipo,
            valor: { items: valorVerificado },
          },
        })
        continue
      }

      if (comp.componente.etiqueta === EtiquetaComponente.flujoAprobacion) {
        const valorFlujoAprobacion =
          datos[`${comp.componente.etiqueta}_${comp.posicion}`]

        if (!valorFlujoAprobacion) continue

        const valorFlujoAprobacionGuardar: ValorFlujoAprobacion =
          await this.flujoAprobacionServicio.armarValorComponenteFlujoAprobacion(
            valorFlujoAprobacion as ValorFlujoAprobacion,
            comp.config as ConfigFlujoAprobacionType,
            verificarValoresRequeridos,
            plantilla.multiplesPara,
            {
              idTipo: participantePropietario.idTipo,
              tipo: participantePropietario.tipoParticipate,
              nombreTipo: participantePropietario.nombreTipo || '',
              idUsuario: participantePropietario.idUsuarioPropietario,
            },
            'visible',
            transaction
          )

        valores.push({
          etiqueta: comp.componente.etiqueta,
          valor: {
            tipo: 'object',
            valor: valorFlujoAprobacionGuardar,
          },
        })
        continue
      }

      if (
        comp.componente.etiqueta === EtiquetaComponente.flujoAprobacionInvisible
      ) {
        const valorFlujoAprobacionInvisible =
          datos[`${comp.componente.etiqueta}_${comp.posicion}`]

        if (!valorFlujoAprobacionInvisible) continue

        const valorFlujoAprobacionInvisibleGuardar: ValorFlujoAprobacion =
          await this.flujoAprobacionServicio.armarValorComponenteFlujoAprobacion(
            valorFlujoAprobacionInvisible as ValorFlujoAprobacion,
            comp.config as ConfigFlujoAprobacionType,
            verificarValoresRequeridos,
            plantilla.multiplesPara,
            {
              idTipo: participantePropietario.idTipo,
              tipo: participantePropietario.tipoParticipate,
              nombreTipo: participantePropietario.nombreTipo || '',
              idUsuario: participantePropietario.idUsuarioPropietario,
            },
            'invisible',
            transaction
          )

        valores.push({
          etiqueta: comp.componente.etiqueta,
          valor: {
            tipo: 'object',
            valor: valorFlujoAprobacionInvisibleGuardar,
          },
        })
        continue
      }

      if (comp.componente.etiqueta === EtiquetaComponente.documentoMasivo) {
        const valorDocumentoMasivo = datos[
          `${comp.componente.etiqueta}_${comp.posicion}`
        ] as ValorDocumentoMasivoType

        const valorDocumentoMasivoGuardar =
          await this.documentoMasivoServicio.obtenerValorDocumentoMasivo(
            verificarValoresRequeridos,
            plantilla.tipo,
            valorDocumentoMasivo,
            origenCreacionDocumento,
            comp.config as ConfiguracionDocumentoMasivoType,
            {
              idTipo: participantePropietario.idTipo,
              tipo: participantePropietario.tipoParticipate,
              nombreTipo: participantePropietario.nombreTipo || '',
              idUsuario: participantePropietario.idUsuarioPropietario,
            },
            transaction
          )

        if (!valorDocumentoMasivoGuardar) {
          continue
        }

        valores.push({
          etiqueta: comp.componente.etiqueta,
          valor: {
            tipo: 'object',
            valor: valorDocumentoMasivoGuardar,
          },
        })
        continue
      }

      if (
        comp.componente.etiqueta === EtiquetaComponente.derivacionAutomatica
      ) {
        const valorDerivacionAutomatica =
          await this.derivacionAutomaticaServicio.obtenerValorComponente(
            datos[
              `${comp.componente.etiqueta}_${comp.posicion}`
            ] as ValorDerivacionAutomatica,
            idDocumento,
            { idHojaRuta: hojaRuta.id, estado: hojaRuta.estado },
            comp.config as ConfigDerivacionAutomaticaType,
            {
              idTipo: participantePropietario.idTipo,
              tipo: participantePropietario.tipoParticipate,
              idUsuario: participantePropietario.idUsuarioPropietario,
            },
            verificarValoresRequeridos,
            origenCreacionDocumento,
            transaction
          )

        if (
          valorDerivacionAutomatica?.derivarA &&
          valorDerivacionAutomatica?.derivarA?.length > 0
        ) {
          derivacionAutomaticaConfigurada = true
        }

        valores.push({
          etiqueta: comp.componente.etiqueta,
          valor: {
            tipo: comp.componente.valorInicial.tipo,
            valor: valorDerivacionAutomatica,
          },
        })
        continue
      }

      if (comp.componente.etiqueta === EtiquetaComponente.archivoAdjunto) {
        const { valorArchivoAdjunto, archivosNuevos, archivosEliminar } =
          await this.archivoAdjuntoServicio.armarValorArchivoAdjunto(
            idDocumento,
            datos[
              `${comp.componente.etiqueta}_${comp.posicion}`
            ] as ValorArchivoAdjunto,
            OrigenUploadFile.FUNCIONARIO,
            comp.config as ConfigArchivoAdjunto,
            verificarValoresRequeridos,
            IdRolEnum.FUNCIONARIO,
            transaction
          )

        archivosAdjuntosNuevos.push(...archivosNuevos)
        archivosAdjuntosEliminar.push(...archivosEliminar)

        valores.push({
          etiqueta: comp.componente.etiqueta,
          valor: {
            tipo: comp.componente.valorInicial.tipo,
            valor: valorArchivoAdjunto,
          },
        })
        continue
      }

      if (comp.componente.etiqueta === EtiquetaComponente.listaContactos) {
        const valorListaContactos: ValorListaContactoType = datos[
          `${comp.componente.etiqueta}_${comp.posicion}`
        ] as ValorListaContactoType

        if (valorListaContactos) {
          valorListaContactos.items?.map((item) => {
            const camposPresentes = CamposRequeridos.every(
              (campos) => campos in item
            )
            if (!camposPresentes) {
              throw new PreconditionFailedException(
                'Existen errores de validación en la lista de contactos.'
              )
            }
          })
        }

        if (
          (!valorListaContactos ||
            (valorListaContactos && valorListaContactos.items?.length === 0)) &&
          comp.config['requerido'] &&
          verificarValoresRequeridos
        ) {
          throw new PreconditionFailedException(
            'La lista de contactos es requerida.'
          )
        }

        const valorVerificado: ValorListaContactoType = valorListaContactos
        if (verificarValoresRequeridos && valorListaContactos) {
          valorVerificado.items = await this.verificarListaContactos(
            valorListaContactos.items
          )
        }

        valores.push({
          etiqueta: comp.componente.etiqueta,
          valor: {
            tipo: comp.componente.valorInicial.tipo,
            valor: valorVerificado,
          },
        })
        continue
      }

      const valor = datos[`${comp.componente.etiqueta}_${comp.posicion}`] || ''

      if (comp.componente.etiqueta === EtiquetaComponente.contenidoHTML) {
        const datosAntiguos = datosDocumentoAntiguos?.find(
          (item) =>
            item.clave === `${comp.componente.etiqueta}_${comp.posicion}`
        )

        const {
          html: valorHTML,
          imagenesEliminar: eliminarImagenesContenidoHTML,
          nuevasImagenes: nuevasImagenesContenidoHTML,
          imagesInContent,
        } = await this.contenidoHtmlServicio.armarContenidoHtml(
          comp.config as ContenidoHTMLConfig,
          valor as string,
          comp.componente.nombre,
          verificarValoresRequeridos,
          datosAntiguos?.valor.valor as string
        )

        if (eliminarImagenesContenidoHTML?.length > 0) {
          imagenesHTMLEliminar.push(...(eliminarImagenesContenidoHTML || []))
        }

        if (nuevasImagenesContenidoHTML?.length > 0) {
          imagenesHTMLNuevas.push(...nuevasImagenesContenidoHTML)
        }

        if (imagesInContent && imagesInContent?.length > 0) {
          imagenesHTMLEnTodoElDocumento.push(...imagesInContent)
        }

        valores.push({
          etiqueta: comp.componente.etiqueta,
          valor: {
            tipo: comp.componente.valorInicial.tipo,
            valor: valorHTML,
          },
        })
        continue
      }

      if (comp.componente.etiqueta === EtiquetaComponente.anulacionDocumento) {
        const valorComponente = datos[
          `${comp.componente.etiqueta}_${comp.posicion}`
        ] as ValorComponenteAnulacionDocumento

        if (
          !valorComponente &&
          comp.config['requerido'] &&
          verificarValoresRequeridos
        ) {
          throw new PreconditionFailedException(
            'Debe seleccionar documentos para anular.'
          )
        }

        if (!valorComponente) continue

        if (valorComponente) {
          valorComponente.items?.map((item) => {
            const camposPresentes = CamposRequeridosCompAnulacionDoc.every(
              (campos) => campos in item
            )
            if (!camposPresentes) {
              throw new PreconditionFailedException(
                'Existen errores de validación en la lista de documentos a anular.'
              )
            }
          })
        }

        const valorVerificado: ItemComponenteAnulacionDocumento[] =
          await this.verificarValorComponenteAnularDocumento(
            valorComponente.items,
            comp.config as ConfiguracionComponenteAnulacionDocumento,
            verificarValoresRequeridos
          )

        valores.push({
          etiqueta: comp.componente.etiqueta,
          valor: {
            tipo: comp.componente.valorInicial.tipo,
            valor: { items: valorVerificado },
          },
        })
        continue
      }

      if (comp.componente.etiqueta === EtiquetaComponente.respuestaCiudadano) {
        const valorRespuestaCiudadano =
          await this.respuestaCiudadanoServicio.armarValorRespuestaCiudadano(
            datos[
              `${comp.componente.etiqueta}_${comp.posicion}`
            ] as ValorRespuestaCiudadanoType,
            hojaRuta,
            comp.config as ConfiguracionRespuestaCiudadanoType,
            verificarValoresRequeridos
          )

        valores.push({
          etiqueta: comp.componente.etiqueta,
          valor: {
            tipo: comp.componente.valorInicial.tipo,
            valor: valorRespuestaCiudadano,
          },
        })
        continue
      }

      if (comp.componente.etiqueta === EtiquetaComponente.textoHTML) {
        const datosAntiguos = datosDocumentoAntiguos?.find(
          (item) =>
            item.clave === `${comp.componente.etiqueta}_${comp.posicion}`
        )

        const {
          valorComponente: valorTextoHTML,
          imagenesAEliminar,
          nuevasImagenesGuardar,
          imagenesEnContenido,
        } = this.textoHtmlServicio.armarTextoHtml(
          comp.config as TextoHTMLConfig,
          datos[`${comp.componente.etiqueta}_${comp.posicion}`] as string,
          datosAntiguos?.valor.valor as string,
          verificarValoresRequeridos
        )

        if (imagenesAEliminar?.length > 0) {
          imagenesHTMLEliminar.push(...imagenesAEliminar)
        }

        if (nuevasImagenesGuardar?.length > 0) {
          imagenesHTMLNuevas.push(...nuevasImagenesGuardar)
        }

        if (imagenesEnContenido && imagenesEnContenido?.length > 0) {
          imagenesHTMLEnTodoElDocumento.push(...imagenesEnContenido)
        }

        valores.push({
          etiqueta: comp.componente.etiqueta,
          valor: {
            tipo: comp.componente.valorInicial.tipo,
            valor: valorTextoHTML,
          },
        })
        continue
      }

      if (comp.componente.etiqueta === EtiquetaComponente.formInputOpciones) {
        const valorFormInputOpciones =
          this.formInputOpcionesServicio.armarOpciones(
            comp.config as ConfigFormInputOpciones,
            datos[
              `${comp.componente.etiqueta}_${comp.posicion}`
            ] as ValorFormInputOpciones,
            verificarValoresRequeridos
          )
        valores.push({
          etiqueta: comp.componente.etiqueta,
          valor: {
            tipo: comp.componente.valorInicial.tipo,
            valor: valorFormInputOpciones,
          },
        })
        continue
      }

      if (comp.componente.etiqueta === EtiquetaComponente.formInputLista) {
        const valorFormInputLista = this.formInputListaServicio.armarLista(
          comp.config as ConfigFormInputLista,
          datos[
            `${comp.componente.etiqueta}_${comp.posicion}`
          ] as ValorFormInputLista,
          verificarValoresRequeridos
        )
        valores.push({
          etiqueta: comp.componente.etiqueta,
          valor: {
            tipo: comp.componente.valorInicial.tipo,
            valor: valorFormInputLista,
          },
        })
        continue
      }

      if (comp.componente.etiqueta === EtiquetaComponente.formInputTexto) {
        const valorFormInputTexto = this.formInputTextoServicio.armarTexto(
          comp.config as ConfigFormInputTexto,
          datos[
            `${comp.componente.etiqueta}_${comp.posicion}`
          ] as ValorFormInputTexto,
          verificarValoresRequeridos
        )
        valores.push({
          etiqueta: comp.componente.etiqueta,
          valor: {
            tipo: comp.componente.valorInicial.tipo,
            valor: valorFormInputTexto,
          },
        })
        continue
      }

      if (comp.componente.etiqueta === EtiquetaComponente.formInputFecha) {
        const valorFormInputFecha = this.formInputFechaServicio.armarFecha(
          comp.config as ConfigFormInputFecha,
          datos[
            `${comp.componente.etiqueta}_${comp.posicion}`
          ] as ValorFormInputFecha,
          verificarValoresRequeridos
        )
        valores.push({
          etiqueta: comp.componente.etiqueta,
          valor: {
            tipo: comp.componente.valorInicial.tipo,
            valor: valorFormInputFecha,
          },
        })
        continue
      }

      if (!valor && verificarValoresRequeridos && comp.config['requerido']) {
        throw new PreconditionFailedException(
          `El campo ${comp.componente.nombre} es requerido`
        )
      }

      if (comp.componente.etiqueta === EtiquetaComponente.referenciaExterna) {
        const valorComponente =
          datos[`${comp.componente.etiqueta}_${comp.posicion}`]

        if (!valorComponente && comp.config['requerido']) {
          throw new PreconditionFailedException(
            'Las referencias externas son requeridas.'
          )
        }

        if (!valorComponente) continue

        const valor = (valorComponente as ReferenciaValorType).items

        const valorVerificado: RefItemType[] = (
          await this.crearActualizarReferenciaDocumentoExterno(
            idDocumento,
            valor.filter((val) => esReferenciaExterna(val.idDocumento)),
            usuarioAuditoria,
            transaction
          )
        )
          .concat(
            await this.crearActualizarReferenciaDocumento(
              idDocumento,
              valor.filter((val) => !esReferenciaExterna(val.idDocumento)),
              usuarioAuditoria,
              transaction
            )
          )
          .sort((a, b) => a.cite.localeCompare(b.cite))

        valores.push({
          etiqueta: comp.componente.etiqueta,
          valor: {
            tipo: comp.componente.valorInicial.tipo,
            valor: { items: valorVerificado },
          },
        })
        continue
      }

      valores.push({
        etiqueta: comp.componente.etiqueta,
        valor: {
          tipo: comp.componente.valorInicial.tipo,
          valor: valor,
        },
      })
    }

    const valorTitulo = plantilla.nombre

    const valorAsunto = valores.find(
      (item) => item.etiqueta === EtiquetaComponente.asunto
    )?.valor.valor as AsuntoValorType | undefined

    const valorClasificacion = valores.find(
      (item) => item.etiqueta === EtiquetaComponente.clasificacion
    )?.valor.valor as ClasificacionValorType | undefined

    const valorReferenciaLondra = valores.find(
      (item) => item.etiqueta === EtiquetaComponente.referencia
    )?.valor.valor as ReferenciaValorType | undefined

    const valorReferenciaExterna = valores.find(
      (item) => item.etiqueta === EtiquetaComponente.referenciaExterna
    )?.valor.valor as ReferenciaExternaValorType | undefined

    const todasReferencias: RefItemType[] = (
      valorReferenciaLondra?.items || []
    ).concat(valorReferenciaExterna?.items || [])

    const referenciasLondra = todasReferencias.filter(
      (ref) => !esReferenciaExterna(ref.idDocumento)
    )

    const referenciasExternas = todasReferencias.filter((ref) =>
      esReferenciaExterna(ref.idDocumento)
    )

    const resumen: ResumenJSON = {
      clasificacion:
        valorClasificacion?.item?.codigo || ('' as ParamClasificacion),
      asunto: valorAsunto || '',
      solicitante: ParamSolicitante.USUARIO_INTERNO,
      referencias: referenciasLondra.length > 0 ? referenciasLondra : undefined,
      referenciasExternas:
        referenciasExternas.length > 0 ? referenciasExternas : undefined,
    }

    // VERIFICAMOS QUE IMAGENES SE DEBEN ELIMINAR DEL CONTENIDO HTML
    let imagenesProcesadasHTMLEliminar: string[] = []
    if (imagenesHTMLEliminar.length > 0) {
      // EVITAMOS QUE LAS IMAGENES QUE SE ENCUENTRAN MAS DE DOS VECES EN EL CONTENIDO SE ELIMINEN
      const set = new Set(imagenesHTMLEliminar)
      imagenesProcesadasHTMLEliminar = Array.from(set).filter(
        (img) =>
          imagenesHTMLEnTodoElDocumento.filter((img2) => img2 === img).length <
            1 && !imagenesHTMLNuevas.find((img2) => img2 === img)
      )
    }

    return {
      valores,
      derivacionAutomaticaConfigurada,
      valorClasificacion,
      valorAsunto,
      valorTitulo,
      resumen,
      plantilla,
      archivosAdjuntosNuevos,
      archivosAdjuntosEliminar,
      imagenesHTMLNuevas,
      imagenesHTMLEliminar: imagenesProcesadasHTMLEliminar,
    }
  }

  // #endregion

  async actualizarValorComponente(
    id: string,
    valor: DatoJSON,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    await this.datoDocumentoRepositorio.actualizar(
      id,
      {
        valor: valor,
      },
      usuarioAuditoria,
      transaction
    )
  }

  private async verificarValorComponenteAnularDocumento(
    items: ItemComponenteAnulacionDocumento[],
    config: ConfiguracionComponenteAnulacionDocumento,
    verificarDocumentos: boolean
  ) {
    if (!config.multiple && items.length > 1) {
      throw new PreconditionFailedException(
        'Solo se puede anular un documento a la vez.'
      )
    }

    const repetidos = items.filter(
      (item, index) =>
        items.findIndex((item2) => item2.idDocumento === item.idDocumento) !==
        index
    )

    if (repetidos.length > 0) {
      throw new PreconditionFailedException(
        'Existen documentos para anular repetidos.'
      )
    }

    if (verificarDocumentos) {
      if (items.length === 0) {
        throw new PreconditionFailedException(
          'No se ha seleccionado ningún documento para anular.'
        )
      }
      for (const item of items) {
        const doc = await this.documentoRepositorio.buscarDocumentoPorId(
          item.idDocumento
        )

        if (!doc) {
          throw new PreconditionFailedException(
            'El documento que desea anular no existe.'
          )
        }

        if (
          !EstadosParaAnularDocumento.includes(doc?.estado as EstadoDocumento)
        ) {
          throw new PreconditionFailedException(
            'El documento que desea anular no se encuentra en estado valido.'
          )
        }

        if (doc.cite.cite !== item.cite) {
          throw new PreconditionFailedException(
            'El documento que desea anular no coincide con el documento seleccionado.'
          )
        }

        if (doc.resumen.asunto !== item.asunto) {
          throw new PreconditionFailedException(
            'El documento que desea anular no coincide con el documento seleccionado.'
          )
        }
      }
    }

    return items.map((item) => ({
      idDocumento: item.idDocumento,
      cite: item.cite,
      asunto: item.asunto,
    }))
  }
}
