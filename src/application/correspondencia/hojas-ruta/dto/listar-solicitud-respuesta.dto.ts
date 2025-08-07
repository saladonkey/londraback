import { ApiProperty } from '@nestjs/swagger'
import { ParamTipoParticipanteHR } from '../../../../common/constants/parametro.enum'
import { PermisosHojaRutaDto } from '../../bandeja-hojas-ruta/dto'
import { TipoPersonaEnum } from '../../solicitudes-ventanilla/dto/crear-solicitud.dto'
import {
  DatosRemitenteSolicitudDto,
  ValorDerivadoDto,
} from '../../bandeja-documentos/dto/detalle-hoja-ruta.dto'
import {
  ItemTareasHojaRutaType,
  TareasCompletadasEnum,
  UsuarioTareaHRType,
} from '../types'

export class ParticipanteDto {
  @ApiProperty({ example: '1', description: 'Id del participante' })
  idTipo: string

  @ApiProperty({
    example: ParamTipoParticipanteHR.ENTIDAD,
    description: 'Tipo de participante',
  })
  tipo: ParamTipoParticipanteHR

  @ApiProperty({
    example: 'Jefe de Auditoría',
    description: 'Nombre del cargo',
  })
  nombreCargo?: string
}

export class ParticipanteCierreDto {
  @ApiProperty({
    example: 'Nombre del usuario',
    description: 'Nombre del usuario que cerró la hoja de ruta',
  })
  nombrePersona: string

  @ApiProperty({
    example: 'Nombre del participante',
    description: 'Nombre del participante que cerró la hoja de ruta',
  })
  nombreParticipante: string

  @ApiProperty({
    example: '2024-01-01T00:00:00.000Z',
    description: 'Fecha de cierre de la hoja de ruta',
  })
  fecha: string

  @ApiProperty({
    example: 'Solicitud atendida',
    description: 'Motivo por el cual ha sido cerrada la hoja de ruta',
  })
  motivoCierre: string | null

  @ApiProperty({
    example: 'fotodeperfildesuario.png',
    description: 'Url de la foto de perfil del usuario si corresponde',
  })
  srcFoto?: string | null

  @ApiProperty({
    example: 'M o F',
    description: 'Genero del usuario si corresponde',
  })
  genero?: string | null
}

export class ParticipanteReaperturaDto {
  @ApiProperty({
    example: 'Nombre del usuario',
    description: 'Nombre del usuario que reabrió la hoja de ruta',
  })
  nombrePersona: string

  @ApiProperty({
    example: 'Nombre del participante',
    description: 'Nombre del participante que reabrió la hoja de ruta',
  })
  nombreParticipante: string

  @ApiProperty({
    example: '2024-01-01T00:00:00.000Z',
    description: 'Fecha de reapertura de la hoja de ruta',
  })
  fecha: string

  @ApiProperty({
    example: 'Solicitud reabierta para adjuntar informe',
    description: 'Motivo por el cual ha sido reabierta la hoja de ruta',
  })
  motivoReapertura: string | null
}

export class ListarSolicitudRespuestaDto {
  @ApiProperty({ example: '1' })
  idHojaRuta: string

  @ApiProperty({ example: 'AGETIC/HRE/2024' })
  cite: string

  @ApiProperty({
    type: ParticipanteDto,
    description: 'Participante que debe atender la solicitud',
  })
  participante: ParticipanteDto

  @ApiProperty({
    example: 'Solicitud de trabajo',
    description: 'Asunto de la hoja de ruta.',
  })
  asunto: string

  @ApiProperty({
    example: TipoPersonaEnum.PERSONA_JURIDICA,
    description: 'Tipo de solicitante',
  })
  tipo: string

  @ApiProperty({
    example: '2024-01-01',
    description: 'Fecha de creación de la hoja de ruta',
  })
  fechaCreacion: string

  @ApiProperty({
    example: '2024-01-01',
    description: 'Fecha de solicitud de la hoja de ruta',
  })
  fechaSolicitud: string | null

  @ApiProperty({
    example: '2024-01-01',
    description: 'Fecha de atención de la hoja de ruta',
  })
  fechaAtencion: string | null

  @ApiProperty({
    example: 'PENDIENTE',
    description: 'Estado de la hoja de ruta',
  })
  estado: string

  @ApiProperty({
    example: TareasCompletadasEnum.GENERE_DOCUMENTO,
    description: 'Indica la acción realizada en la hoja de ruta',
  })
  accionRealizada?: string | null

  @ApiProperty({
    type: PermisosHojaRutaDto,
    description: 'Acciones permitidas para la hoja de ruta',
  })
  accionesPermitidas: PermisosHojaRutaDto

  @ApiProperty({
    type: ValorDerivadoDto,
    description: 'Valor derivado de la hoja de ruta',
  })
  valorDerivadoPor: ValorDerivadoDto | undefined

  @ApiProperty({
    type: ValorDerivadoDto,
    description: 'Valor derivado de la hoja de ruta',
  })
  valorDerivadoA?: ValorDerivadoDto | undefined

  @ApiProperty({
    type: Array<UsuarioTareaHRType>,
    description: 'Tareas que debe realizar el usuario en la hoja de ruta.',
  })
  revisionesDocumento?: ItemTareasHojaRutaType[]

  @ApiProperty({
    type: ParticipanteCierreDto,
    description: 'Participante que cerró la hoja de ruta',
  })
  cerradoPor?: ParticipanteCierreDto

  @ApiProperty({
    type: ParticipanteReaperturaDto,
    description: 'Participante que reabrió la hoja de ruta',
  })
  reabiertoPor?: ParticipanteReaperturaDto

  @ApiProperty({
    type: String,
    example: 'AGETIC/0001/2024',
    description: 'Cite de la hoja de ruta padre.',
  })
  citeHojaRutaPadre?: string | undefined

  @ApiProperty({
    type: Boolean,
    example: false,
    description: 'Indica si la hoja de ruta es una copia.',
  })
  esCopia?: boolean | null

  @ApiProperty({
    type: Number,
    example: 1,
    description: 'Número de tareas pendientes de la hoja de ruta.',
  })
  tareasPendientes: number

  @ApiProperty({
    description:
      'Indica el participante con el que se encuentra la hoja de ruta.',
  })
  participanteConHojaRuta?: {
    nombreParticipante: string
    nombrePersona: string
    srcFotoPerfil?: string | null
    genero?: string | null
  }

  @ApiProperty({
    description: 'Indica si la hoja de ruta es un derivado.',
    example: 'La hoja de ruta no tiene derivaciones.',
  })
  mensajeDerivadoPor?: string

  @ApiProperty({
    description: 'Obtiene el mensaje para mostrar si tiene tareas pendientes.',
    example: 'Tienes 1 documento que requiere tu atención.',
  })
  mensajeTareasPendientes?: string

  remitente: DatosRemitenteSolicitudDto

  nombreVentanillaRecepcion: string | null

  @ApiProperty({
    description: 'Indica si la solicitud tuvo una respuesta',
    example: true,
  })
  solicitudConRespuesta: boolean

  @ApiProperty({
    description: 'Indica si la solicitud fue agrupada',
  })
  seAgrupoEn?: {
    cite: string
    id: string
    fecha: string
  }

  @ApiProperty({
    description: 'Ids de las etiquetas asociadas a esta hoja de ruta',
  })
  etiquetas: Array<string>

  @ApiProperty({
    type: Number,
    description: 'Cantidad de usuarios a los que se compartió la hoja de ruta',
    example: '2',
  })
  cantidadUsuariosCompartidos?: number
}
