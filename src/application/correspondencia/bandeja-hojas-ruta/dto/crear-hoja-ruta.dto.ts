import { TipoParticipanteDto } from '../../bandeja-documentos/dto'
import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, MaxLength, MinLength } from '../../../../common/validation'
import { ConfigDocJSON } from '../../documentos/constant'

export class CrearHojaRutaDocumentoDto extends TipoParticipanteDto {
  @ApiProperty({
    example: 'Solicitud de certificado de trabajo gestión 2024',
    description: 'Asunto de la hoja de ruta',
  })
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(100)
  asunto: string

  @ApiProperty({
    example: false,
    description: 'Indica si tiene permiso para visualizar el documento',
  })
  configuracion?: ConfigDocJSON | null

  idPlantilla: string
  valores: Record<string, string | number | boolean | object>
}
