import { IsNotEmpty, IsString } from '../../../../common/validation'

export class ConsultaHojaRutaDto {
  @IsString()
  @IsNotEmpty()
  cite: string
}
