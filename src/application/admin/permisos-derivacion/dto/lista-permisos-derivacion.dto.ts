import { ApiProperty } from '@nestjs/swagger'
import { TipoPermisosDerivacionEnum } from '../constant'

export class ListaPermisosDerivacionDto {
  @ApiProperty({
    description: 'id del permiso(CARGO, VENTANILLA, GC)',
    example: '1',
  })
  idTipo: string

  @ApiProperty({
    description: 'tipo del permiso',
    example: 'CARGO, VENTANILLA, ..',
  })
  tipo: TipoPermisosDerivacionEnum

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

  @ApiProperty({
    example: 'fotodeperfildeusuario.png',
    description: 'Url de la foto de perfil del usuario si corresponde',
  })
  fotoPerfil?: string | null

  @ApiProperty({
    example: 'M o F',
    description: 'Genero del usuario si corresponde',
  })
  genero?: string | null

  @ApiProperty({
    example: 'http://fotodeperfildeusuario.png',
    description: 'Url de la foto de perfil del usuario si corresponde',
  })
  srcFoto?: string | null
}
