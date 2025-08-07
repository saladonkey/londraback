import { ApiProperty } from '@nestjs/swagger'
import { ParamSolicitante } from '../../../../common/constants/parametro.enum'
import { EstadoHojaRuta } from '../../hojas-ruta/constant'
import { TipoPermisosDerivacionEnum } from '../../../admin/permisos-derivacion/constant'
import { RespuestaCiudadanoType } from '../../../componentes/respuesta-ciudadano/types'

export class DetalleSolicitudDto {
  @ApiProperty({
    description: 'Cite de la hoja de ruta',
    example: 'AGETIC/0001/2024',
  })
  citeHojaRuta: string

  @ApiProperty({
    description: 'Asunto de la solicitud',
    example: 'Solicitud de información',
  })
  asunto: string

  @ApiProperty({
    description: 'Observaciones de la solicitud',
    example: 'Atención urgente',
  })
  observaciones?: string

  @ApiProperty({
    description: 'Cite del documento',
    example: 'AGETIC/DOC/NI/001/2024',
  })
  citeDocumento: string

  @ApiProperty({
    description: 'Solicitante del documento',
    example: ParamSolicitante.ENTIDAD_PUBLICA,
  })
  solicitante: ParamSolicitante

  @ApiProperty({
    description: 'Remitente del documento',
    example: 'Mariano Diaz',
  })
  remitente?: string

  @ApiProperty({
    description: 'Cargo del remitente',
    example: 'Jefe de unidad',
  })
  cargo?: string

  @ApiProperty({
    description: 'Correo del remitente',
    example: 'correo@prueba.com',
  })
  correo?: string

  @ApiProperty({
    description: 'Usuario al que se le derivara la solicitud',
  })
  derivacion?: {
    idTipo: string
    tipo: TipoPermisosDerivacionEnum
    idUsuario: string | null
    nombre?: string
  }

  @ApiProperty({
    description: 'Cite referencial del documento',
    example: 'MIN/0001-20/30/2024',
  })
  citeReferencial?: string

  @ApiProperty({
    description: 'Institución del remitente',
    example: 'Agencia de gobierno',
  })
  institucion?: string

  @ApiProperty({
    description: 'Archivo principal',
  })
  archivoPrincipal?: {
    nombre: string
    url: string
  }

  @ApiProperty({
    description: 'Archivos adjuntos',
  })
  adjuntos: Array<{
    id: string
    tipo: string
    uploaded: boolean
    nombreUUID: string
    tamanioBytes: number
    nombreOriginal: string
    url: string
  }>

  @ApiProperty({
    description: 'Estado de la hoja de ruta',
    example: EstadoHojaRuta.NUEVO,
  })
  estado: EstadoHojaRuta

  respuestaSolicitud?: RespuestaCiudadanoType[]
}
