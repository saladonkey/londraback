import { ApiProperty } from '@nestjs/swagger'
export class RespuestaRecepcionSolicitudNidoDto {
  @ApiProperty({
    description: 'Identificador de la transacción',
    example: 'f3157cc5-c5ba-4b24-bf63-c2cc9d46f4d6',
    required: false,
  })
  idTransaccion: string

  @ApiProperty({
    description: 'Número de la solicitud',
    example: 'HR/0001/2025',
    required: false,
  })
  hojaRutaDestinatario: string

  @ApiProperty({
    description: 'Fecha de la recepción de la solicitud',
    example: '2021-07-01T00:00:00.000Z',
    required: false,
  })
  fechaCreacion: string
}
