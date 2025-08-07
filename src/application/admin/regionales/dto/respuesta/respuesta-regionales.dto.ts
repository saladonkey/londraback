import { ApiProperty } from '@nestjs/swagger'

export class GestorCorrespondenciaRespuestaDto {
  @ApiProperty({ example: 'ACTIVO' })
  estado: string

  @ApiProperty({ example: '1' })
  id: string
}

export class ListaRegionalesRespuestaDto {
  @ApiProperty({ example: 'ACTIVO' })
  estado: string

  @ApiProperty({ example: '1' })
  id: string

  @ApiProperty({ example: 'Regional San Lorenzo' })
  nombre: string

  @ApiProperty({ example: 'SNL' })
  sigla: string

  @ApiProperty({ example: '#FF0000' })
  color: string

  @ApiProperty({ type: GestorCorrespondenciaRespuestaDto })
  gestorCorrespondencia: GestorCorrespondenciaRespuestaDto

  @ApiProperty({ type: GestorCorrespondenciaRespuestaDto })
  gestorCorrespondenciaSalida: GestorCorrespondenciaRespuestaDto
}
export class CreacionRespuestaDto {
  @ApiProperty({ example: '1' })
  id: string
}

export class ListaColoresRegionalRespuestaDto {
  @ApiProperty({ example: '#000000' })
  codigoColor: string

  @ApiProperty({ example: true })
  asignado: boolean
}
