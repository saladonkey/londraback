import { ApiProperty } from '@nestjs/swagger'
import { IsOptional } from 'class-validator'

export class ActualizarUsuarioDto {
  @ApiProperty()
  @IsOptional()
  estado?: string | null

  @ApiProperty()
  @IsOptional()
  correoElectronico?: string

  @ApiProperty()
  @IsOptional()
  contrasena?: string | null

  @ApiProperty()
  @IsOptional()
  intentos?: number | null

  @ApiProperty()
  @IsOptional()
  fechaBloqueo?: string | null

  @ApiProperty()
  @IsOptional()
  codigoDesbloqueo?: string | null

  @ApiProperty()
  @IsOptional()
  codigoActivacion?: string | null

  @ApiProperty()
  @IsOptional()
  codigoTransaccion?: string | null

  @ApiProperty()
  @IsOptional()
  codigoRecuperacion?: string | null

  @IsOptional()
  ciudadaniaDigital?: boolean | null

  @ApiProperty()
  @IsOptional()
  fotoPerfil?: string | null
}

export class PreferenciasDto {
  @ApiProperty({
    example: 'dark',
    description: 'Tema de la interfaz del usuario, puede ser "dark" o "light".',
  })
  tema?: string

  @ApiProperty({
    example: 'orange',
    description:
      'Color de contraste seleccionado por el usuario (orange, purple, etc.).',
  })
  colorContraste?: string

  @ApiProperty({
    example: 'CARD',
    description:
      'Vista de la bandeja de documentos y hojas de ruta, puede ser "LISTA" o "CARD".',
  })
  modoVistaTabla?: string

  @ApiProperty({
    description:
      'Indica si la rotación automática de documentos está habilitado en modo CARD.',
    example: true,
  })
  rotacionAutomaticaCard?: boolean
}
