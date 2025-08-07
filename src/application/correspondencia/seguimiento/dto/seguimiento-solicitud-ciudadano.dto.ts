import { EstadoDerivacion } from '../../derivaciones/constant'
import { ApiProperty } from '@nestjs/swagger'
import { EstadoHojaRuta } from '../../hojas-ruta/constant'

export class ValorDerivacionParticipanteDigital {
  @ApiProperty({
    description: 'Fecha de derivación',
    example: '2021-07-21T18:25:43.511Z',
  })
  fecha: string

  @ApiProperty({
    description: 'Nombre del destinatario',
    example: 'Juan Perez',
  })
  nombre: string

  @ApiProperty({
    description: 'Género del destinatario',
    example: 'F',
  })
  genero?: string

  @ApiProperty({
    description: 'Título del destinatario',
    example: 'Director',
  })
  titulo?: string

  @ApiProperty({
    description: 'Acción que realizo el participante',
    example: 'Recepción de la solicitud',
  })
  accion?: string

  @ApiProperty({
    description:
      'Documento de respuesta emitido por la entidad para el ciudadano.',
    example: 'Documento de respuesta',
  })
  docRespuesta?: {
    nombreUUID: string
    nombre: string
    tamanioBytes: number
    url: string
  }
}

export class SeguimientoSolicitudCiudadanoDto {
  @ApiProperty({
    description: 'Estado de la derivación',
    example: EstadoDerivacion.PENDIENTE,
  })
  estado: EstadoDerivacion

  @ApiProperty({
    description: 'Valor de derivación por que participante',
    type: ValorDerivacionParticipanteDigital,
  })
  derivadoPor?: ValorDerivacionParticipanteDigital

  @ApiProperty({
    description: 'Valor de derivación A',
    type: ValorDerivacionParticipanteDigital,
  })
  derivadoA?: ValorDerivacionParticipanteDigital
}

export class DetalleSeguimientoSolicitud {
  @ApiProperty({
    description:
      'Detalle de la hoja de ruta para el seguimiento de la solicitud',
  })
  hojaRuta: {
    id: string
    cite: string
    asunto: string
    estado: EstadoHojaRuta
  }

  seguimiento: SeguimientoSolicitudCiudadanoDto[]
}
