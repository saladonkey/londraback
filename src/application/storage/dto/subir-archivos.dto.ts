import { ApiProperty } from '@nestjs/swagger'
import { IsEnum, IsOptional } from '../../../common/validation'

export enum OrigenUploadFile {
  FOTO_PERFIL = 'foto',
  LOGO_ENTIDAD = 'logo',
  IMAGENES_EDITOR_HTML = 'editor',
  NIDO_LONDRAS = 'nido',
  FUNCIONARIO = 'funcionario',
  VENTANILLA = 'ventanilla',
  VENTANILLA_DIGITAL = 'ventanilla-digital',
}

export class SubirArchivosDto {
  @ApiProperty({
    example: OrigenUploadFile.FOTO_PERFIL,
    description: 'Origen de la subida de archivos',
  })
  @IsEnum(OrigenUploadFile)
  origen: OrigenUploadFile

  @ApiProperty({
    example: '1',
    description: 'Id de documento existente',
  })
  @IsOptional()
  documento?: string

  @ApiProperty({
    example: '1',
    description: 'Id de la plantilla que se crea',
  })
  @IsOptional()
  plantilla?: string

  @ApiProperty({
    example: ['archivo1.pdf', 'archivo2.pdf'],
    description: 'Archivos a subir',
  })
  archivos: Array<Express.Multer.File>

  @ApiProperty({
    example: '1a2b3c4d5e6f7g8h9i0j',
    description: 'Transacción de la subida de archivos',
  })
  transactionId: string

  @ApiProperty({
    type: 'string',
    example: 'archivo1.pdf',
    description: 'Nombre del archivo',
  })
  fileName: string
}
