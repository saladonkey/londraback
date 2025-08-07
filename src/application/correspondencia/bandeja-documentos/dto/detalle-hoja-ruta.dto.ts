import { EstadoHojaRuta } from '../../hojas-ruta/constant'
import { ApiProperty } from '@nestjs/swagger'
import { DocumentoInfo } from './detalle-documento.dto'
import { PermisosHojaRutaDto } from '../../bandeja-hojas-ruta/dto'
import {
  ParamPrioridadDerivacion,
  ParamSolicitante,
} from '../../../../common/constants/parametro.enum'
import { DerivacionesUsuarioHojaRutaDto } from './derivaciones-usuario-hoja-ruta.dto'
import { ParticipanteCierreDto } from '../../hojas-ruta/dto'

export class HojaRutaAgrupadaDto {
  @ApiProperty({
    example: '2024-01-01T00:00:00.000Z',
    description: 'Fecha de creación de la hoja de ruta',
  })
  fechaAgrupacion: string

  @ApiProperty({
    example: 'AGETIC/0001/2024',
    description: 'Cite de la hoja de ruta',
  })
  cite: string

  @ApiProperty({
    example: '1',
    description: 'Identificador de la hoja de ruta agrupada',
  })
  id: string
}

export class ValorVentanillaRecepcionDto {
  @ApiProperty({
    example: 'Nombre de la ventanilla',
    description: 'Nombre de la ventanilla de recepción de la hoja de ruta',
  })
  nombre: string

  @ApiProperty({
    example: 'Usuario de la ventanilla',
    description: 'Usuario de la ventanilla de recepción de la hoja de ruta',
  })
  usuario: string

  @ApiProperty({
    example: '2024-01-01T00:00:00.000Z',
    description: 'Fecha de recepción de la hoja de ruta',
  })
  fecha: string
}

export class ValorPrioridadDto {
  @ApiProperty({
    example: 'IMPORTANTE',
    description: 'Nombre de la prioridad',
  })
  codigo?: ParamPrioridadDerivacion

  @ApiProperty({
    example: '#ffff00',
    description: 'color de prioridad',
  })
  color?: string
}

export class ValorDerivadoDto {
  @ApiProperty({
    example: 'Nombre del usuario',
    description: 'Nombre del usuario que debe atender la hoja de ruta',
  })
  nombrePersona?: string

  @ApiProperty({
    example: 'CARGO',
    description: 'Tipo de participante',
  })
  tipoParticipante: string

  @ApiProperty({
    example: 'Jefe de Recursos Humanos',
    description: 'Nombre del tipo de participante',
  })
  nombreParticipante: string

  @ApiProperty({
    example: '2024-01-01T00:00:00.000Z',
    description: 'Fecha de derivación de la hoja de ruta',
  })
  fechaDerivacion?: string

  prioridad?: ValorPrioridadDto | null

  @ApiProperty({
    example: 'Para su conocimiento y posterior cierre.',
    description: 'Proveido de la derivación de la hoja de ruta.',
  })
  proveido: string | null

  @ApiProperty({
    description:
      'Tiempo de atención que tiene el participante para atender la solicitud',
  })
  tiempoAtencion: { titulo: string; color: string } | null

  @ApiProperty({
    example: 'fotodeperfildeusuario.png',
    description: 'Url de la foto de perfil del usuario si corresponde',
  })
  srcFoto?: string | null

  @ApiProperty({
    example: 'M o F',
    description: 'Genero del usuario si corresponde',
  })
  genero?: string | null
}

export class HojaRutaInfo {
  @ApiProperty({
    type: String,
    example: '1',
    description: 'Identificador de la hoja de ruta',
  })
  id: string

  @ApiProperty({
    type: String,
    example: 'AGETIC/0001/2024',
    description: 'Cite de la hoja de ruta',
  })
  cite: string

  @ApiProperty({
    type: String,
    example: 'Solicitud de trabajo',
    description: 'Fecha de creación de la hoja de ruta',
  })
  asunto: string

  @ApiProperty({
    type: EstadoHojaRuta,
    example: EstadoHojaRuta.CERRADO,
    description: 'Estado de la hoja de ruta',
  })
  estado: EstadoHojaRuta

  @ApiProperty({
    type: PermisosHojaRutaDto,
    description: 'Acciones permitidas para la hoja de ruta',
  })
  accionesPermitidas: PermisosHojaRutaDto

  @ApiProperty({
    description: 'Referencias de la hoja de ruta.',
    example: ['AGETIC/0001/2024'],
  })
  referencias?: Array<{
    id: string
    cite: string
  }>

  @ApiProperty({
    type: Boolean,
    example: false,
    description: 'Indica si la hoja de ruta es una copia.',
  })
  esCopia: boolean

  @ApiProperty({
    type: [HojaRutaAgrupadaDto],
    description: 'Hojas de ruta que se agruparon a la principal.',
  })
  hojasRutaAgrupadas?: HojaRutaAgrupadaDto[]

  @ApiProperty({
    type: HojaRutaAgrupadaDto,
    description: 'Hojas de ruta en la que se agrupo.',
  })
  hojaRutaAgrupadaEn?: HojaRutaAgrupadaDto

  @ApiProperty({
    type: String,
    example: 'AGETIC/0001/2024',
    description: 'Cite de la hoja de ruta padre.',
  })
  citeHojaRutaPadre?: string

  @ApiProperty({
    type: DocumentoInfo,
    description: 'Documento principal de la hoja de ruta.',
  })
  documentoPrincipal?: DocumentoInfo

  idDocumentoPrincipal: string

  @ApiProperty({
    type: ValorDerivadoDto,
    description: 'Información de la derivación de la hoja de ruta.',
  })
  derivadoPor?: ValorDerivadoDto | null

  @ApiProperty({
    type: ValorDerivadoDto,
    description: 'Información de la derivación echa de la hoja de ruta.',
  })
  derivadoA?: ValorDerivadoDto | null

  @ApiProperty({
    type: ParticipanteCierreDto,
    description: 'Información del cierre de la hoja de ruta.',
  })
  cerradoPor?: ParticipanteCierreDto | null

  @ApiProperty({
    type: ValorVentanillaRecepcionDto,
    description: 'Información de la derivación de la hoja de ruta.',
  })
  ventanillaRecepcion?: ValorVentanillaRecepcionDto

  @ApiProperty({
    description: 'Información de la derivación de la hoja de ruta.',
  })
  participante?: {
    idTipo: string
    tipo: string
  }

  @ApiProperty({
    type: ValorDerivadoDto,
    description: 'Derivaciones realizadas de una hoja de ruta.',
  })
  derivacionesRealizadas: DerivacionesUsuarioHojaRutaDto[]

  origenHojaRuta: string
  datosSolicitante?: {
    nombrePersona: string
    fechaCreacion: string
    titulo: string
    tipoPersona: string
    solicitante: string
    genero?: string | null
    srcFoto?: string | null
  }

  @ApiProperty({
    description: 'Ids de las etiquetas asociadas a esta hoja de ruta',
  })
  etiquetas: Array<string>

  @ApiProperty({
    description:
      'Indica si la hoja de ruta tiene adjuntos que se deben sincronizar',
  })
  sincronizarAdjuntos?: boolean
}

export class DatosRemitenteSolicitudDto {
  nombrePersona: string
  fechaCreacion: string
  titulo: string
  tipoSolicitante: ParamSolicitante
}

export class DatosEtiquetaDto {
  id: string
  nombre: string
  color: string
}
