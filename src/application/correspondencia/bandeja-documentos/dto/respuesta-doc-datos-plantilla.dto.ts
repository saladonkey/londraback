import { ConfigDocJSON, EstadoDocumento } from '../../documentos/constant'
import {
  ParamTipoPlantilla,
  ParamValidezLegal,
} from '../../../../common/constants/parametro.enum'
import { ApiProperty } from '@nestjs/swagger'
import { EstadoHojaRuta } from '../../hojas-ruta/constant'
import { PermisosDocumentosDto } from './permisos-documentos.dto'
import { ConfigPaginaDto } from '../../../admin/plantillas/dto/crear-plantilla.dto'
import { SolicitudesExternasSalidaEstado } from '../../documentos/entity/solicitudes-externas-salida.entity'

export class HojaRutaDetalleDocumento {
  @ApiProperty({
    example: '1',
    description: 'Id del documento',
  })
  id: string

  @ApiProperty({
    example: 'CITE-2021-0001',
    description: 'Cite del documento',
  })
  cite: string

  @ApiProperty({
    example: 'Asunto del documento',
    description: 'Asunto del documento',
  })
  asunto: string

  @ApiProperty({
    description:
      'Usuario al que se solicitara la asociación del documento a una hoja de ruta.',
  })
  usuarioAsociacion?: {
    nombre: string
    titulo: string
  }

  @ApiProperty({
    example: EstadoHojaRuta.EN_PROCESO,
    description: 'Estado del documento',
  })
  estado: EstadoHojaRuta

  @ApiProperty({
    example: true,
    description: 'Indica si la hoja de ruta esta con el participante actual',
  })
  estaConParticipante?: boolean
}

export class DatosPlantillaDocumento {
  @ApiProperty({
    example: '1',
    description: 'Id de la plantilla',
  })
  id: string

  @ApiProperty({
    example: 'Nota Interna',
    description: 'Nombre de la plantilla',
  })
  nombre: string

  @ApiProperty({
    example: ParamTipoPlantilla.ANULACION,
    description: 'Tipo de plantilla',
  })
  tipo: ParamTipoPlantilla

  @ApiProperty({
    example: 'NI',
    description: 'Sigla de la plantilla',
  })
  sigla: string

  @ApiProperty({
    example: ParamValidezLegal.CIUDADANIA_DIGITAL,
    description: 'Validez legal de la plantilla',
  })
  validezLegal: ParamValidezLegal

  @ApiProperty({
    example: true,
    description: 'Multiples para',
  })
  multiplesPara: boolean

  @ApiProperty({
    example: '{}',
    description: 'Componentes de la plantilla',
  })
  componentes: Record<string, object>

  @ApiProperty({
    example: `{ orientacion, tamanio, margenIzquierdo, margenDerecho, margenSuperior, margenInferior }`,
    description: 'Configuración de la página',
  })
  configPagina: ConfigPaginaDto | null
}

export class DocumentoDatosPlantilla {
  @ApiProperty({
    example: '1',
    description: 'Id del documento',
  })
  id: string

  @ApiProperty({
    example: EstadoDocumento.EN_REVISION,
    description: 'Estado del documento',
  })
  estado: EstadoDocumento

  @ApiProperty({
    example:
      '{"cargo": "Cargo de la persona","asunto": "Asunto del documento"}',
    description: 'Resumen del documento',
  })
  resumen: any

  @ApiProperty({
    example: 'CITE-2021-0001',
    description: 'Cite del documento',
  })
  cite: string

  @ApiProperty({
    example: '{nombre: "archivo.pdf", url: "http://__URL__/archivo.pdf"}',
    description: 'Nombre del archivo principal',
  })
  archivoGenerado?: {
    id: string
    nombre: string
    url: string
  }

  @ApiProperty({
    type: HojaRutaDetalleDocumento,
    description: 'Datos de la hoja de ruta del documento',
  })
  hojaRuta: HojaRutaDetalleDocumento

  @ApiProperty({
    type: PermisosDocumentosDto,
    description: 'Permisos del documento para un usuario',
  })
  accionesPermitidas: PermisosDocumentosDto

  @ApiProperty({
    example:
      '{"cargo": "Cargo de la persona","asunto": "Asunto del documento"}',
    description: 'Datos del documento',
  })
  valores?: Record<string, object>
  plantilla?: DatosPlantillaDocumento

  observacion?: Record<string, string> // IDENTIFICAMOS LAS OBSERVACIONES POR COMPONENTE

  @ApiProperty({
    example: false,
    description: 'Indica si tiene permiso para visualizar el documento',
  })
  tienePermiso: boolean

  @ApiProperty({
    example: false,
    description: 'Indica si tiene permiso para visualizar el documento',
  })
  configuracion?: ConfigDocJSON | null

  @ApiProperty({
    description: 'Datos del documento que se envió a otra entidad',
  })
  solicitudExterna?: {
    datosOrigen: {
      estado:
        | SolicitudesExternasSalidaEstado.ENVIADO
        | SolicitudesExternasSalidaEstado.PENDIENTE
      entidad: { sigla: string; nombre: string }
      fecha: string
    }
    datosDestino: {
      estado:
        | SolicitudesExternasSalidaEstado.PENDIENTE
        | SolicitudesExternasSalidaEstado.ACEPTADO
        | SolicitudesExternasSalidaEstado.RECHAZADO
      entidad: { sigla: string; nombre: string }
      fecha?: string
      observacion?: string
      estadoServicio?: { activo: boolean; mensaje: string }
    }
  }
}
