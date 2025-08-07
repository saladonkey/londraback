import {
  ParamPrioridadDerivacion,
  ParamSolicitante,
  ParamTipoParticipanteHR,
} from '../../../../common/constants/parametro.enum'
import { OrigenHojaRuta } from '../constant'

export enum TareasHojaRutaEnum {
  COMPLETAR_DOCUMENTO_BORRADOR = 'Completar documento en borrador',
  REVISAR_DOCUMENTO = 'Revisar documento',
  REVISAR_DOCUMENTO_OBSERVADO = 'Revisar documento observado',
  REVISAR_DOCUMENTO_RECHAZADO = 'Revisar documento rechazado',
  REVISAR_DOCUMENTO_ASOCIACION = 'Revisar documento para asociación',
  REVISAR_DOCUMENTO_OBSERVADO_POR_SISTEMA = 'Revisar documento observado por el sistema',
  // DOCUMENTO_ENVIADO_REVISION = 'Documento enviado para revisión',
  // DOCUMENTO_OBSERVADO = 'Documento observado',
  // DOCUMENTO_REVISADO = 'Documento revisado',
}

// NOTA.- Estos valores no deben contener el caracter "," porque se lo utiliza para separar los valores en el filtro de búsqueda
export enum TareasCompletadasEnum {
  GENERE_DOCUMENTO = 'Agregué nuevos documentos',
  DOCUMENTO_ENVIADO_REVISION = 'Documento enviado para revisión',
  DOCUMENTO_ENVIADO_REVISION_DERIVACION_AUTOMATICA = 'Documento enviado para revisión con derivación automática',
  DOCUMENTO_ENVIADO_PARA_ASOCIACION = 'Documento enviado para asociación',
  DOCUMENTO_OBSERVADO = 'Observé un documento',
  DOCUMENTO_REVISADO = 'Documento revisado',
  CERRE_HOJA_RUTA = 'Cerré hoja de ruta',
  AGRUPE_LA_HOJA_RUTA = 'Agrupé la hoja de ruta',
}

export type ItemTareasHojaRutaType = {
  idDocumento: string
  fecha?: Date
  usuario?: UsuarioTareaHRType
  tarea: string
}

export type TareasHojaRutaType = {
  pendientes: ItemTareasHojaRutaType[]
  documentosEnRevision: string[]
  ultimaTareaCompletada: TareasCompletadasEnum | null
}

export type UsuarioTareaHRType = {
  idUsuario: string
  nombrePersona: string
  tipoParticipante: string
  idTipoParticipante: string
  nombreParticipante: string
  fechaAsignacion: Date
}

export type DatosOrigenHojaRutaJSON = {
  /**
   * Origen de la hoja de ruta
   */
  origen: OrigenHojaRuta

  /**
   * Tipo de participante de la hoja de ruta USUARIO | CARGO | VENTANILLA
   */
  tipoParticipante: ParamTipoParticipanteHR

  /**
   * Id del tipo participante idUsuario | idCargo | idVentanilla
   */
  idTipoParticipante: string

  /**
   * Indica si el solicitante tiene cargo interino o no
   */
  participanteInterino?: boolean | null

  /**
   * Nombre del tipo participante',
   * @example: 'Mario Aguilar | Pedro Salazar | Ventanilla 1'
   */
  nombre: string

  /** Titulo del tipo participante',
   * @example: 'Ciudadano | Jefe de Oficina de Atención al Ciudadano | Ventanilla'
   */
  titulo: string

  /**
   * Id del usuario auditoria que crea la hoja de ruta
   */
  idUsuario: string
}

export type ParticipanteHojaRutaJSON = {
  /**
   * Id del destinatario
   */
  idUsuario: string | null

  /**
   * Tipo de participante
   */
  tipo: ParamTipoParticipanteHR

  /**
   * Id del destinatario
   */
  idTipo: string

  /**
   * Tipo de asignación interino del cargo del usuario.
   */
  cargoInterino?: boolean

  /**
   * Nombre del destinatario
   */
  nombrePersona: string

  /**
   * Asignación del destinatario
   */
  titulo: string

  // TODO - considerar el hecho de que este valor se está guardando en hojas_ruta.datos_solicitante como JSON, ver si es posible removerlo
  /**
   * Url de la foto de perfil del usuario si corresponde
   */
  fotoPerfil?: string | null

  // TODO - considerar el hecho de que este valor se está guardando en hojas_ruta.datos_solicitante como JSON, ver si es posible removerlo
  /**
   * Genero del usuario si corresponde
   * @example 'M' o 'F'
   */
  genero?: string | null

  /**
   * Fecha de asignación al usuario
   */
  fechaAsignacion: Date

  /**
   * Indica el proveido con el que se derivo al participante
   */
  proveido: string
}

export type ParticipanteDerivacionJSON = {
  /**
   * Indica si la hoja de ruta esta con el participante
   */
  estaConmigo?: boolean

  participante: ParticipanteHojaRutaJSON

  prioridad?: ParamPrioridadDerivacion | null
  fechaDerivacion: Date
  proveido: string
  tiempoAtencion?: Date | null

  tareasPendientes?: ItemTareasHojaRutaType[]
}

export type DatosSolicitanteJSON = {
  solicitante: ParamSolicitante

  /**
   * Tipo de participante
   */
  tipoParticipante: ParamTipoParticipanteHR | null

  /**
   * Id del tipo de participante
   */
  idTipoParticipante: string | null

  /**
   * Indica si el solicitante tiene cargo interino o no
   */
  participanteInterino?: boolean | null

  /**
   * Nombre del solicitante
   */
  nombrePersona: string

  /**
   * Titulo del solicitante
   */
  titulo: string

  /**
   * Id del usuario
   */
  idUsuario: string | null

  /**
   * Url de la foto de perfil del usuario si corresponde
   */
  fotoPerfil?: string | null

  /**
   * Genero del usuario si corresponde (M, F)
   */
  genero?: string | null
}
