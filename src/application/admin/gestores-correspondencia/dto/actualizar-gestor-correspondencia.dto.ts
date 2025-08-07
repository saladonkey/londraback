import { ApiProperty } from '@nestjs/swagger'
import { GestorCorrespondenciaEstado } from '../constant'

export class ActualizarGestorCorrespondenciaDto {
  @ApiProperty({
    description: 'Nombre del gestor de correspondencia',
    example: 'Gestor de correspondencia Regional La Paz',
  })
  nombre: string

  @ApiProperty({
    description: 'Estado del gestor de correspondencia',
    example: GestorCorrespondenciaEstado.ACTIVO,
    enum: GestorCorrespondenciaEstado,
  })
  estado: GestorCorrespondenciaEstado
}
