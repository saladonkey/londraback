import { IsNotEmpty, IsString } from '../../../../common/validation'

export class ConsultaDocumentoDto {
  @IsString()
  @IsNotEmpty()
  citeDocumento: string

  @IsString()
  @IsNotEmpty()
  codigo: string
}
