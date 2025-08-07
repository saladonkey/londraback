import { TipoParticipanteDto } from './tipo-participante.dto'
import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, MaxLength, MinLength } from '../../../../common/validation'

export class AsociarDocumentoNuevaHojaRutaDto extends TipoParticipanteDto {
  @ApiProperty({
    example: 'Solicitud de certificado de trabajo gestión 2024',
    description: 'Asunto de la hoja de ruta',
  })
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(100)
  asunto: string
}

export class AsociarDocumentoHojaRutaExistenteDto extends TipoParticipanteDto {
  @ApiProperty({
    example: '1',
    description: 'ID de la nueva hoja de ruta a asociar al documento',
  })
  @IsNotEmpty()
  idHojaRuta: string
}
