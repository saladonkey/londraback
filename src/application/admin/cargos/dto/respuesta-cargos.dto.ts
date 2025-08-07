import { ApiProperty } from '@nestjs/swagger'

export class RespuestaCargosDto {
  estado: string
  id: string
  nombre: string
  numeroAsignacion: string
  tipo: string
  modalidad: string
  idOrganismo: string
  nombreOrganismo: string
  estadoOrganismo: string
  idRegional: string
  nombreRegional: string
  estadoRegional: string
  colorRegional: string
  designaciones: Array<{
    nombre: string
    tipo: string
  }>
}

export class RespuestaCargosUsuariosDto {
  @ApiProperty({
    example: 'ACTIVO',
    description: 'Estado del cargo',
    type: String,
  })
  estado: string

  @ApiProperty({
    example: '1',
    description: 'Identificador del cargo',
    type: String,
  })
  id: string

  @ApiProperty({
    example: 'Cargo 1',
    description: 'Nombre del cargo',
    type: String,
  })
  nombre: string

  @ApiProperty({
    example: 'MAE',
    description: 'Tipo de cargo',
    type: String,
  })
  tipo: string

  @ApiProperty({
    example: 'Tiempo indefinido',
    description: 'Tipo de modalidad de cargo',
    type: String,
  })
  modalidad: string

  @ApiProperty({
    example: '1',
    description: 'Identificador del organismo',
    type: String,
  })
  idOrganismo: string

  @ApiProperty({
    example: '1',
    description: 'ID del usuario',
    type: String,
  })
  idUsuario: string | null

  @ApiProperty({
    example: '1',
    description: 'ID del usuario cargo',
    type: String,
  })
  idUsuarioCargo: string | null

  @ApiProperty({
    example: 'JUAN PEREZ - Jefe de unidad',
    description: 'Nombre del cargo con el nombre del usuario',
    type: String,
  })
  usuarioCargoNombre: string
}
