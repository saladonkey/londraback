import { IsNotEmpty } from '../../../common/validation'

export class ActualizarProveidoDto {
  @IsNotEmpty()
  proveido: string
  estado?: string
}
