import { ApiProperty } from '@nestjs/swagger'
import { TipoDerivacion } from '../../derivaciones/dto/derivar-hoja-ruta.dto'
import { EstadoHojaRuta } from '../../hojas-ruta/constant'

export enum TipoCommitDerivacion {
  COMMIT = 'COMMIT',
  CREATE = 'CREATE',
  MERGE = 'MERGE',
}

export class DetalleSeguimientoHojaRutaDto {
  @ApiProperty({
    description: 'Datos de la hoja de ruta',
  })
  hojaRuta: {
    id: string
    cite: string
    estado: EstadoHojaRuta
    asunto: string
    citeHojaRutaPadre?: string
  }

  @ApiProperty({
    description: 'Items para el seguimiento de una hoja de ruta',
  })
  seguimiento: SeguimientoHojaRutaDto[]
}

export class SeguimientoHojaRutaDto {
  id: string
  @ApiProperty({ example: 'Profesional en desarrollo de software I' })
  titulo: string

  @ApiProperty({
    isArray: true,
  })
  documentos: Array<{
    id: string
    cite: string
  }>

  @ApiProperty({
    isArray: true,
  })
  eventos: Array<{
    fecha: string
    accion: string
    mensaje: string
    nombre: string | null
    titulo: string | null
  }>

  tieneAgrupaciones: boolean

  @ApiProperty({
    enum: TipoCommitDerivacion,
    example: 'Estado del documento',
  })
  git: TipoCommitDerivacion

  @ApiProperty()
  hojaRuta: {
    id: string
    cite: string
    tipo: TipoDerivacion
  }

  @ApiProperty({ example: '1', nullable: true })
  hojaRutaPadre: {
    id: string
    cite: string
  } | null

  @ApiProperty({
    example: '1',
    nullable: true,
    description: 'Hoja de ruta a la que se agrupo',
  })
  hojaRutaAgrupada: {
    cite: string
    id: string
  } | null

  @ApiProperty({ example: 'Juan Perez' })
  nombre: string

  @ApiProperty({ example: 'fotousuario.jpg' })
  srcFoto?: string

  @ApiProperty({ example: 'CIUDADANO, GESTOR, VENTANILLA, FUNCIONARIO' })
  tipoParticipante?: string

  @ApiProperty({ example: 'genero: M o F' })
  genero?: string

  @ApiProperty({ example: 'Archivar' })
  proveido: string

  idDerivacionPadre: string | null

  fechaAtencion: string | null

  fechaRecepcion: string | null

  estado: 'UNIÓ' | 'CERRADO' | 'EN_PROCESO'
}

export interface HojaRutaiType {
  // NO SE USA
  cite: string
  id: string
  tipo: string
}
