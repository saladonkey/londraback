import {
  TipoDestinoPermisosDocumentosEnum,
  TipoOrigenPermisosDocumentosEnum,
} from '../constant'
import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty } from 'class-validator'

export class CrearPermisoDocumentosDto {
  @ApiProperty({
    description:
      'Id de la tabla origen (id_organismo | id_cargo | id_ventanilla | id_gestor_correspondencia)',
    example: '1',
  })
  @IsNotEmpty()
  origenId: string

  @ApiProperty({
    description:
      'Tabla origen (organismo | cargo | ventanilla | gestor_correspondencia)',
    example: 'organismo',
  })
  @IsNotEmpty()
  origenTipo: TipoOrigenPermisosDocumentosEnum
  tipoDocumentos: string[]
  destino: DestinoPermisoDocumentosType[]
}
export class DestinoPermisoDocumentosType {
  @ApiProperty({
    description:
      'Id de la tabla destino (id_organismo | id_usuario) con su tipo: idDestino-tipoDestino',
    example: '1-USUARIO',
  })
  destino: string
  tipoDocumentos: string[]
  detallesPermiso: DetallePermisoDocumentosType[]
}
export class DetallePermisoDocumentosType {
  idPlantilla: string
  idDocumentos: string[]
}

export class CrearActualizarPermisoDocumentosDto {
  origenId: string
  origenTipo: TipoOrigenPermisosDocumentosEnum
  destinoId: string
  destinoTipo: TipoDestinoPermisosDocumentosEnum
  tipoDocumentos: string[]
  detallesPermiso: DetallePermisoDocumentosType[]
}
