import { ApiProperty } from '@nestjs/swagger'
import { EstadoHojaRuta } from '../../hojas-ruta/constant'
import { ArchivoAdjuntoDocumentoInfo } from './detalle-documento.dto'
import { ParamValidezLegal } from '../../../../common/constants/parametro.enum'
import { MensajeParticipacionDocumento } from '../constant'
import { PermisosDocumentosDto } from './permisos-documentos.dto'

class UsuarioPropietarioDto {
  @ApiProperty({
    type: String,
    example: '1',
    description: 'Identificador del usuario',
  })
  id: string

  @ApiProperty({
    type: String,
    example: 'Juan Perez',
    description: 'Nombre completo del usuario',
  })
  nombreCompleto: string

  @ApiProperty({
    type: String,
    example: 'Director de AGETIC',
    description: 'Cargo del usuario',
  })
  cargo: string

  @ApiProperty({
    type: String,
    example: 'M',
    description: 'Número de documento del usuario',
  })
  genero?: string | null

  @ApiProperty({
    type: String,
    example: 'https://www.agetic.gob.bo/foto.jpg',
    description: 'URL de la foto de perfil del usuario',
  })
  srcFoto?: string
}

export class DocumentoSimpleInfoDto {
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
    example: 'Documento Externo Físico',
    description: 'Tipo del documento',
  })
  tipo: string

  @ApiProperty({
    type: String,
    example: 'Publico',
    description: 'clasificacion publico',
  })
  clasificacion: string

  @ApiProperty({
    description: 'Fecha de creación del documento',
    example: '10/10/2024',
  })
  fechaCreacion: string

  @ApiProperty({
    description: 'Fecha de última modificación del documento',
    example: '10/10/2024',
  })
  fechaModificacion: string | null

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
  } | null

  adjuntos?: ArchivoAdjuntoDocumentoInfo[]

  @ApiProperty({
    type: String,
    example: {
      id: 2,
      cite: 'AGETIC/0001/2024',
      asunto: 'Informe técnico mensual',
      esCopia: false,
      citeHojaRutaPadre: 'AGETIC/0001/2024',
    },
  })
  hojaRuta: {
    id: string
    cite: string
    asunto: string
    esCopia?: boolean
    citeHojaRutaPadre?: string
  }

  @ApiProperty({
    example: MensajeParticipacionDocumento.VIA,
    description: 'Tipo de participación en el documento',
  })
  tipoParticipacion?: MensajeParticipacionDocumento

  validezLegal: ParamValidezLegal

  @ApiProperty({
    type: PermisosDocumentosDto,
    description: 'Permisos del documento para un usuario',
  })
  accionesPermitidas?: PermisosDocumentosDto

  @ApiProperty({
    type: Number,
    example: '2',
    description: 'Cantidad de usuarios a los que se compartio el documento',
  })
  cantidadUsuariosCompartidos?: number

  @ApiProperty({
    type: UsuarioPropietarioDto,
    description: 'Usuario propietario del documento',
  })
  creadoPor?: UsuarioPropietarioDto

  @ApiProperty({
    description: 'Tamaño total del documento en megas',
  })
  tamanioMegaBytes?: number | string
}
