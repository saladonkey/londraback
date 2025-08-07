import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, IsString } from '../../../common/validation'

export class CiteParamsDto {
  @ApiProperty({
    description: 'Número de CITE asociado al documento',
    example: 'AGETIC/LP/DGE/AP/NI/010/2025',
  })
  @IsString()
  @IsNotEmpty()
  cite: string
}

export class CiParamsDto {
  @ApiProperty({
    description: 'Número de cédula de identidad',
    example: '8635493217',
  })
  @IsString()
  @IsNotEmpty()
  ci: string
}

export class DatosSolicitudDto {
  @ApiProperty({
    description: 'Código del CITE relacionado con la solicitud',
    example: 'AGETIC/LP/DGE/AP/NI/011/2025',
  })
  @IsString()
  @IsNotEmpty()
  cite: string

  @ApiProperty({
    description: 'Número de cédula de identidad',
    example: '8635493217',
  })
  @IsString()
  @IsNotEmpty()
  ci: string
}

export class NombreArchivoAdjuntoDto {
  @ApiProperty({
    description: 'Id de archivo adjunto',
    example: '2ce70cf8-ae94-49f0-bdcb-1a82811813f6?ci=8635493217',
  })
  @IsString()
  @IsNotEmpty()
  nombreFisico: string
}
