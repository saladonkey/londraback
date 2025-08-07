import { IsNotEmpty } from 'class-validator'

export class EnviarDocumentoExternoDto {
  @IsNotEmpty()
  idHojaRuta: string
}
