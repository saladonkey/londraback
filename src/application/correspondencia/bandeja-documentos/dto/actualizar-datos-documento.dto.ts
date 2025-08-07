import {
  MENSAJE_DOCUMENTO_SIN_CITE,
  MENSAJE_HOJA_RUTA_SIN_CITE,
} from '../../../../common/constants'
import { TipoParticipanteDto } from './tipo-participante.dto'
import { ApiProperty } from '@nestjs/swagger'

export class ActualizarDatosDocumentoDto extends TipoParticipanteDto {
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
}
