import { ApiProperty } from '@nestjs/swagger'
import { TipoOrigenPermisosDocumentosEnum } from '../constant'

export class ListaPermisosDocumentosDto {
  @ApiProperty({
    description: 'id del permiso(CARGO, VENTANILLA, GC)',
    example: '1',
  })
  idTipo: string

  @ApiProperty({
    description: 'tipo del permiso',
    example: 'CARGO, VENTANILLA, ..',
  })
  tipo: TipoOrigenPermisosDocumentosEnum

  @ApiProperty({
    description: 'Nombre de la asignación',
    example: 'Ventanilla Fisica 1',
  })
  nombre: string // Nombre VENTANILLA | PERSONA | GESTOR | ENTIDAD | ORGANISMO

  @ApiProperty({
    description: 'Titulo de la asignación',
    example: 'Ventanilla',
  })
  titulo?: string // | "Ventanilla" o "V Digital" | {nombreCargo}   | "Ciudadano"     | "Gestor de correspondencia" | "Entidad"       | {siglaOrganismo}  |

  @ApiProperty({
    description: 'Id del usuario asignado',
    example: '1',
  })
  idUsuario?: string

  @ApiProperty({
    description: 'Indica si el cargo del usuario es tipo interino.',
    example: true,
  })
  cargoInterino: boolean
}
