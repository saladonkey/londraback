import { ApiProperty } from '@nestjs/swagger'
import { EstadoHojaRuta } from '../../hojas-ruta/constant'
import { PermisosDocumentosDto } from './permisos-documentos.dto'
import { ParamTipoPlantilla } from '../../../../common/constants/parametro.enum'

export class DocumentoInfo {
  @ApiProperty({
    type: String,
    example: '1',
    description: 'Identificador del documento',
  })
  id: string

  @ApiProperty({
    type: String,
    example: 'AGETIC/DOC/0001/2024',
    description: 'Cite del documento',
  })
  cite: string

  @ApiProperty({
    type: String,
    example: 'Solicitud de trabajo',
    description: 'Asunto del documento',
  })
  asunto: string

  @ApiProperty({
    type: String,
    example: 'Clasificación',
    description: 'Clasificación del documento',
  })
  clasificacion: string

  @ApiProperty({
    type: String,
    example: EstadoHojaRuta.CERRADO,
    description: 'Estado del documento',
  })
  estado: string

  archivoGenerado: {
    id: string
    nombre: string
    url: string
    nombreUUID: string
  } | null

  @ApiProperty({
    type: PermisosDocumentosDto,
    example: {
      tabla: ['EDITAR', 'SEGUIMIENTO', 'VER', 'ELIMINAR'],
      visor: ['APROBAR', 'OBSERVAR'],
      editor: ['ENVIAR', 'GUARDAR'],
    },
    description: 'Acciones permitidas para el documento',
  })
  accionesPermitidas: PermisosDocumentosDto

  adjuntos: ArchivoAdjuntoDocumentoInfo[]

  @ApiProperty({
    description: 'Tipo de plantilla del documento.',
    example: ParamTipoPlantilla.ESTANDAR,
  })
  tipoPlantilla: ParamTipoPlantilla

  @ApiProperty({
    type: 'String',
    description: 'Fecha de creación del documento.',
    example: '12/12/2024',
  })
  fechaCreacion: string

  @ApiProperty({
    type: 'String',
    description: 'Fecha de actualización del documento.',
    example: '13/12/2024',
  })
  fechaModificacion: string

  @ApiProperty({
    type: 'Boolean',
    description: 'Indica si el documento requiere atención del usuario actual.',
    example: false,
  })
  requiereAtencion: boolean

  @ApiProperty({
    type: 'Boolean',
    description: 'Indica si el documento es el principal de la hoja de ruta.',
    example: false,
  })
  documentoPrincipal: boolean

  @ApiProperty({
    description: 'Tipo de documento creado por plantilla.',
    example: 'Nota Interna',
  })
  tipoDocumento: string

  @ApiProperty({
    description: 'Indica el estado del documento enviado a otra entidad.',
    example: false,
  })
  estadoSolicitudExterna?: string
}

export class ArchivoAdjuntoDocumentoInfo {
  id: string
  nombre: string
  url: string
  nombreUUID: string
  idDocumento: string
}
