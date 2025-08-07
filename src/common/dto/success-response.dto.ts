import { CodigosRespuestaLondraEnum } from '../constants'
import { IsOptional } from '../validation'

export class SuccessResponseDto<T> {
  @IsOptional()
  finalizado: boolean

  @IsOptional()
  mensaje: string

  @IsOptional()
  datos: T
}

export class SuccessResponseNidoDto<T> {
  @IsOptional()
  codigoRespuesta: CodigosRespuestaLondraEnum

  @IsOptional()
  mensaje: string

  @IsOptional()
  datos?: T
}
