import { ApiProperty } from '@nestjs/swagger'
class ErrorDto {
  @ApiProperty({ example: false })
  finalizado: boolean

  @ApiProperty({ example: 404 })
  codigo: number

  @ApiProperty({ example: 1741702054 })
  timestamp: number
}

class DocumentoDatosDto {
  @ApiProperty({ example: '45', description: 'ID del documento encontrado' })
  id: string

  @ApiProperty({
    example:
      'Solicitud de aprobación de presupuesto para el proyecto AGETIC 2025',
    description: 'Asunto del documento',
  })
  asunto: string

  @ApiProperty({ example: '10/03/2025', description: 'Fecha del documento' })
  fecha: string | null
}
export class ErrorVerificarDocumentoDto extends ErrorDto {
  @ApiProperty({ example: 'El documento consultado no se encontró' })
  mensaje: string
}
export class VerificarDocumentoResponseDto {
  @ApiProperty({
    example: true,
    description: 'Indica si la operación fue finalizada correctamente',
  })
  finalizado: boolean

  @ApiProperty({
    example: '¡Tarea completada con éxito!',
    description: 'Mensaje de confirmación',
  })
  mensaje: string

  @ApiProperty({
    type: DocumentoDatosDto,
    description: 'Datos del documento encontrado',
  })
  datos: DocumentoDatosDto
}

export class ErrorObtenerDocumentoDto extends ErrorDto {
  @ApiProperty({
    example: 'Documento no encontrado o no contiene un estado válido',
  })
  mensaje: string
}

export class ReferenciaDto {
  @ApiProperty({ example: '41' })
  id: string

  @ApiProperty({
    example:
      'Solicitud de aprobación de presupuesto para el proyecto AGETIC 2025',
  })
  asunto: string

  @ApiProperty({ example: 'AGETIC/LP/DGE/AP/NI/009/2025' })
  cite: string

  @ApiProperty({ example: '10/03/2025' })
  fecha: string
}

export class AdjuntoDto {
  @ApiProperty({ example: '2ce70cf8-ae94-49f0-bdcb-1a82811813f6' })
  id: string

  @ApiProperty({ example: '1_4983671568270886135.pdf' })
  nombreOriginal: string
}

export class FirmaDocumentoDto {
  @ApiProperty({ example: 'GARMENDIA HURST DIAMAR' })
  nombrePersona: string

  @ApiProperty({ example: 'FIRMA_DIGITAL' })
  validezLegal: string

  @ApiProperty({ example: false })
  firmado: boolean

  @ApiProperty({ nullable: true, example: null })
  fechaAprobacionFirma: string | null
}

export class DatosDocumentoDto {
  @ApiProperty({
    example: 'JVBERi0xLjQKMSAwIG9iago8PAovVGl0bGUgKP7.....',
  })
  base64: string

  @ApiProperty({ type: [ReferenciaDto] })
  referencias: ReferenciaDto[]

  @ApiProperty({
    // type: [ReferenciaDto]
    example: [],
  })
  referenciasExternas: ReferenciaDto[]

  @ApiProperty({ type: [AdjuntoDto] })
  adjuntos: AdjuntoDto[]

  @ApiProperty({ type: [FirmaDocumentoDto] })
  firmasDocumentos: FirmaDocumentoDto[]
}

export class RespuestaDocumentoDto {
  @ApiProperty({ example: true })
  finalizado: boolean

  @ApiProperty({ example: '¡Tarea completada con éxito!' })
  mensaje: string

  @ApiProperty({ type: DatosDocumentoDto })
  datos: DatosDocumentoDto
}

export class DatosAdjuntoDto {
  @ApiProperty({ example: 'JVBERi0xLjQKMSAwIG9iago8PAovVGl0bGUgKP7.....' })
  base64: string
}
export class RespuestaAdjuntoDto {
  @ApiProperty({ example: true })
  finalizado: boolean

  @ApiProperty({ example: '¡Tarea completada con éxito!' })
  mensaje: string

  @ApiProperty({ type: DatosAdjuntoDto })
  datos: DatosAdjuntoDto
}

export class ErrorAdjuntoDto extends ErrorDto {
  @ApiProperty({
    example: 'El documento asociado al archivo adjunto no existe',
  })
  mensaje: string
}
