import {
  ParamTipoAsignacionCargo,
  ParamTipoParticipacionDoc,
  ParamTipoParticipanteHR,
} from '../../../../common/constants/parametro.enum'
import { EtiquetaComponente } from '../../../componentes'
import { DatoJSON } from '../../../admin/plantillas/constant'
import { EstadoDocumento, ResumenJSON } from '../../documentos/constant'
import { DatosPlantillaDocumentoDto } from '../../documentos/dto'
import { EstadoHojaRutaDocumento } from '../../hojas-ruta/constant'
import { UsuarioCargoEstado } from '../../../admin/cargos/constant'

export type ParticipantesDocumentoType = {
  id: string
  idUsuario: string
  idCargo: string | null
  tipoParticipacion: ParamTipoParticipacionDoc
}

export type ComponentesDatosInicialesPlantillaType = {
  id: string
  idComponente: string
  etiqueta: EtiquetaComponente
  config: object
  configInicial: object
  valorInicial: DatoJSON
  valorEjemplo: DatoJSON
  posicion: number
}

export type DocumentoFlujoAprobacionType = {
  idDocumento: string
  resumen: ResumenJSON
  idUsuarioPropietario: string
  datosPlantilla: DatosPlantillaDocumentoDto
  hojaRutaDoc: {
    idDerivacion: string | null
    estado: EstadoHojaRutaDocumento
  }
  datos: Array<{ id: string; clave: string; valor: DatoJSON }>

  cicloActual?: number
}

export type ParticipantePropietarioDocType = {
  ordenParticipacion: number
  idUsuario: string
  idCargo: string | null
  tipoAsignacionCargo: ParamTipoAsignacionCargo
  estadoAsignacionCargo: UsuarioCargoEstado
  esMAE: boolean
  nombreCargo: string | null
  nombrePersona: string
  id: string // id_participante_doc
  tipoParticipacion: ParamTipoParticipacionDoc
  idRegional: string | null
  idOrganismo: string | null
  genero?: string | null
  fotoPerfil?: string | null
}

export type BandejaParticipantesDocumentoType = {
  idRevisionDoc: string | undefined
  idDocumento: string
  idHojaRuta: string
  cicloActual: number
}

export enum MensajeParticipacionDocumento {
  PARA_ASOCIACION = 'Acepté asociación a hoja de ruta',
  PARA = 'Revisé como PARA',
  VIA = 'Revisé como VÍA',
  DE = 'Revisé como DE',
  PROPIETARIO = 'Generé el documento',
  NINGUNA = 'No participé en el documento',
}

export const EstadosDocumentosEliminar = [
  EstadoDocumento.BORRADOR,
  EstadoDocumento.OBSERVADO,
  EstadoDocumento.ASOCIACION_RECHAZADA,
]

export const EstadosDocumentosEditar = [
  EstadoDocumento.BORRADOR,
  EstadoDocumento.OBSERVADO,
]

export type TodasParticipacionesType = {
  tipo: ParamTipoParticipanteHR // CARGO
  idTipoList: string[] // [todos cargos que tengo y tuve] 1, 2, 3 // acciones ver
  tieneParticipacionActiva: boolean // [cargo actual activo] | acciones: crear, editar, enviar
  participacionActivaEsMAE?: boolean // [si cargo actual activo es MAE]
}
