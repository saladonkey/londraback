import {
  AccionesSeguimientoDocumento,
  ColoresSeguimientoDocumento,
  IconosSeguimientoDocumento,
} from '../types'
import { ApiProperty } from '@nestjs/swagger'
import { EstadoDocumento } from '../../documentos/constant'
import { EstadoFirmaAprobDocumento } from '../../aprobaciones-firmas/constant'
import { EstadoRevision } from '../../revisiones-doc/contant'
import { ParamValidezLegal } from '../../../../common/constants/parametro.enum'

export class SeguimientoDocumentoDto {
  accion: AccionesSeguimientoDocumento
  icono?: IconosSeguimientoDocumento
  color?: ColoresSeguimientoDocumento
  fechaAccion: string
  nombres: string
  genero: string | undefined
  cargo: string | undefined
  tipoParticipacion: string
  props: {
    position: 'left' | 'right'
  }
  observaciones: string | undefined
  estado: EstadoRevision
  urlFotoPerfil?: string
}

export type DocumentoInfoSeguimiento = {
  id: string
  cite: string
  asunto: string
  estado: EstadoDocumento
  validezLegal: ParamValidezLegal
}

export type ParticipantesDocSeguimiento = {
  id: string
  nombre: string
  titulo?: string
  genero?: string
  srcFoto?: string
  fechaFirmaAprobacion: string | undefined
  estado: EstadoFirmaAprobDocumento
}

export class ItemDatosSeguimientoDocExterno {
  @ApiProperty({
    description: 'Icono de la acción',
    example: 'ENVIO',
  })
  iconoAccion: string

  @ApiProperty({
    description: 'Fecha de la acción',
    example: '2021-07-20T00:00:00.000Z',
  })
  fecha: string

  @ApiProperty({
    description: 'Acción realizada',
    example: 'Rechazo la solicitud',
  })
  accion: string

  @ApiProperty({
    description: 'Nombre de la persona que realizó la acción',
    example: 'Juan Perez',
  })
  nombrePersona: string

  @ApiProperty({
    description: 'Nombre de la entidad que realizó la acción',
    example: 'Municipalidad de La Paz',
  })
  nombreEntidad: string

  @ApiProperty({
    description: 'Mensaje de error u observación que tiene',
    example: 'Existen adjuntos duplicados',
  })
  mensaje: string // envió, recibió, etc
}

export class DetalleSeguimientoDocumentoDto {
  @ApiProperty({
    description: 'Información del documento',
  })
  documento: DocumentoInfoSeguimiento

  @ApiProperty({
    description: 'Lista de participantes que aprobaron de un documento',
  })
  participantes: ParticipantesDocSeguimiento[]

  @ApiProperty({
    type: [SeguimientoDocumentoDto],
    description: 'Lista de seguimiento de un documento',
  })
  seguimiento: SeguimientoDocumentoDto[]

  @ApiProperty({
    description: 'Indica si el documento tiene seguimiento externo',
    example: false,
  })
  tieneSeguimientoExterno: boolean

  @ApiProperty({
    description: 'Lista de seguimiento externo de un documento',
    type: [ItemDatosSeguimientoDocExterno],
  })
  datosSeguimientoExterno?: ItemDatosSeguimientoDocExterno[]
}
