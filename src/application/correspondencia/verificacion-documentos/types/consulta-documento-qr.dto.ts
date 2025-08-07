import { IsNotEmpty, IsString, Length } from '../../../../common/validation'

export class ConsultaDocumentoQR {
  @IsNotEmpty()
  @IsString()
  @Length(6, 6, { message: 'El código proporcionado no es válido' })
  codigo: string
}
