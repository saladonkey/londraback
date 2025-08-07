import { ApiProperty } from '@nestjs/swagger'
import { EstadoHojaRuta } from '../../correspondencia/hojas-ruta/constant'

export class RespuestaSeguimientoNidoDto {
  @ApiProperty({
    example: '12/07/2021',
    description: 'Fecha de asignación de la solicitud',
  })
  fechaAsignacion: Date | string

  @ApiProperty({
    example: 'Solicitud de información',
    description: 'Asunto de la solicitud',
  })
  asunto: string

  @ApiProperty({
    example: EstadoHojaRuta.EN_PROCESO,
    description: 'Estado de la solicitud',
    enum: EstadoHojaRuta,
  })
  estado: string

  @ApiProperty({
    example: 'Juan Pérez',
    description: 'Nombre del responsable con el que se encuentra la solicitud',
  })
  responsable: string

  @ApiProperty({
    example: 'Gerente de ventas',
    description: 'Cargo del responsable',
  })
  cargo: string

  @ApiProperty({
    example: 'Unidad de ventas',
    description: 'Unidad a la que pertenece el responsable',
  })
  unidad: string

  @ApiProperty({
    example: 'Se encuentra en proceso de revisión',
    description: 'Observaciones sobre el estado de la solicitud',
  })
  observacion: string
}
