import { TipoPermisosDerivacionEnum } from '../../../admin/permisos-derivacion/constant'
import { ParamSolicitante } from '../../../../common/constants/parametro.enum'
import { ApiProperty } from '@nestjs/swagger'
import {
  CorreoLista,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  MaxLength,
  MinLength,
} from '../../../../common/validation'

export class ModificarSolicitudCiudadanoDto {
  @ApiProperty({
    description: 'Asunto de la solicitud',
    example: 'Solicitud de información',
  })
  @MinLength(3)
  asunto: string

  @ApiProperty({
    description: 'Contenido de la solicitud',
    example: 'Solicito información sobre ...',
  })
  @IsOptional()
  observaciones?: string

  @ApiProperty({
    description: 'Nombre del remitente',
    example: 'Juan Pérez',
  })
  @MinLength(3)
  @IsOptional()
  remitente?: string

  @ApiProperty({
    description: 'Cargo del remitente',
    example: 'Jefe de área',
  })
  @MinLength(3)
  @IsOptional()
  cargo?: string

  @ApiProperty({
    description: 'Cite referencial del documento.',
    example: 'MINEDU-2021-0001',
  })
  @IsOptional()
  citeReferencial?: string

  @ApiProperty({
    description: 'Correo del usuario donde desea ser notificado',
    example: 'prueba@gmail.com',
  })
  @IsNotEmpty()
  @IsEmail()
  @CorreoLista()
  @IsOptional()
  @MaxLength(70)
  @MinLength(4)
  correo?: string

  @ApiProperty({
    description: 'Institución del solicitante',
    example: 'Ministerio de Educación',
  })
  @MinLength(3)
  @IsOptional()
  institucion?: string

  @ApiProperty({
    description: 'Tipo de solicitante',
    example: ParamSolicitante.ENTIDAD_PRIVADA,
  })
  solicitante: ParamSolicitante

  @ApiProperty({
    description: 'Lista de archivos adjuntos a la solicitud',
  })
  archivos: Array<{
    uuid: string
    nombre: string
  }>
  derivacion?: {
    idTipo: string
    tipo: TipoPermisosDerivacionEnum
    idUsuario: string | null
  }
}

export class ArmarFlujoDerivacionAutomaticaDto {
  idTipo: string
  tipo: TipoPermisosDerivacionEnum
  idUsuario: string | null
}
