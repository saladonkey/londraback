import { ApiProperty } from '@nestjs/swagger'

class DetalleListaHojaRutaDto {
  @ApiProperty({
    description: 'Nombre de la persona asignada a la hoja de ruta',
    example: 'Miriam Perez',
  })
  asignadoA: string

  @ApiProperty({
    description:
      'Proveido de la hoja de ruta con la que llego a la persona asignada',
  })
  proveido: string

  @ApiProperty({
    description: 'Fecha de asignación de la hoja de ruta',
    example: '2021-07-01T00:00:00.000Z',
  })
  fechaAsignacion: string

  @ApiProperty({
    description: 'Cargo de la persona asignada con la hoja de ruta',
    example: 'Jefe de Oficina',
  })
  cargo: string
}
export class RespuestaListaHojasRutaNidoDto {
  @ApiProperty({
    description: 'Identificador de la hoja de ruta',
    example: '1',
  })
  id: string

  @ApiProperty({
    description: 'Cite de la hoja de ruta',
    example: 'AGE-2021-0000001',
  })
  citeHojaRuta: string

  @ApiProperty({
    description: 'Asunto de la hoja de ruta',
    example: 'Solicitud de información',
  })
  asunto: string

  @ApiProperty({
    description: 'Solicitante de la hoja de ruta',
    example: 'Juan Perez',
  })
  remitente: string // SOLO NOMBRE

  @ApiProperty({
    description: 'Fecha de la remisión de la hoja de ruta',
    example: '2021-07-01T00:00:00.000Z',
  })
  fechaRemision: string

  @ApiProperty({
    description:
      'Detalle de la hoja de ruta, asignado, proveido, fecha y cargo',
    type: DetalleListaHojaRutaDto,
  })
  detalle: DetalleListaHojaRutaDto
}
