import { ApiProperty } from '@nestjs/swagger'
import { TipoDestinoPermisosDocumentosEnum } from '../constant'

export class PermisoVentanillaDigitalDto {
  @ApiProperty({
    description: 'id del permiso(CARGO, VENTANILLA, GC)',
    example: '1',
  })
  idTipo: string

  idUsuario: string | null

  @ApiProperty({
    description: 'nombre del permiso',
    example: 'Profesional de desarrollo, Ventanilla Paz,..',
  })
  nombre: string

  @ApiProperty({
    description: 'tipo del permiso',
    example: 'CARGO, VENTANILLA, ..',
  })
  tipo: TipoDestinoPermisosDocumentosEnum
}
