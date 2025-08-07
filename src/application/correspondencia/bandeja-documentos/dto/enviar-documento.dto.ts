import { ApiProperty } from '@nestjs/swagger'
import { TipoParticipanteDto } from './tipo-participante.dto'
import { IsNotEmpty, MaxLength, MinLength } from 'class-validator'
import { IsOptional } from '../../../../common/validation'
import {
  MENSAJE_DOCUMENTO_SIN_CITE,
  MENSAJE_HOJA_RUTA_SIN_CITE,
} from '../../../../common/constants'
import { ConfigDocJSON } from '../../documentos/constant'

export class EnviarDocumentoDto extends TipoParticipanteDto {}

export class GuardarEnviarDocumentoDto extends TipoParticipanteDto {
  @ApiProperty({
    description: 'Valores a actualizar',
    example: {
      asunto: 'Solicitud de certificado de trabajo',
      cite: {
        fecha: '2021-09-01',
        codigo: '123',
        cite: MENSAJE_DOCUMENTO_SIN_CITE,
        hojaRuta: MENSAJE_HOJA_RUTA_SIN_CITE,
      },
    },
  })
  valores: Record<string, string | number | boolean | object>

  @ApiProperty({
    example: '1',
    description:
      'ID de la hoja de ruta a la que se asociará el nuevo documento',
  })
  @IsNotEmpty()
  @IsOptional()
  idHojaRuta?: string

  @ApiProperty({
    example: 'Solicitud de certificado de trabajo gestión 2024',
    description: 'Asunto de la hoja de ruta',
  })
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(100)
  @IsOptional()
  asuntoHojaRuta?: string

  @ApiProperty({
    example: '1',
    description:
      'ID de la plantilla que se utilizará para crear un nuevo documento',
  })
  @IsNotEmpty()
  @IsOptional()
  idPlantilla?: string

  @ApiProperty({
    example: false,
    description: 'Indica si tiene permiso para visualizar el documento',
  })
  configuracion?: ConfigDocJSON | null
}
