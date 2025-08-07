import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import {
  LIMITE_MAX,
  LIMITE_MIN,
  PAGINA_MIN,
} from '../../../common/dto/paginacion-query.dto'
import {
  IsInt,
  IsNumber,
  IsOptional,
  Max,
  Min,
} from '../../../common/validation'
import { Transform, Type } from 'class-transformer'

export class FiltroListaHojasRutaNidoDto {
  @ApiProperty({
    description: 'Cite de la hoja de ruta',
    example: 'AGE-2021-0000001',
    required: false,
  })
  @IsOptional()
  citeHojaRuta?: string

  @ApiProperty({
    description: 'Remitente de la hoja de ruta',
    example: 'Juan Perez',
    required: false,
  })
  @IsOptional()
  remitente?: string

  @ApiProperty({
    description: 'Mes de la hoja de ruta',
    example: '12',
  })
  @Transform(({ value }) => Number(value))
  @IsNumber()
  @Min(1)
  @Max(12)
  mes: number

  @ApiProperty({
    description: 'Año de la hoja de ruta',
    example: '2021',
  })
  @Transform(({ value }) => Number(value))
  @IsNumber()
  @Min(2000)
  @Max(9999)
  gestion: number

  @ApiPropertyOptional({
    minimum: LIMITE_MIN,
    maximum: LIMITE_MAX,
    default: LIMITE_MIN,
  })
  @Type(() => Number)
  @IsInt()
  @Min(LIMITE_MIN, {
    message: `El valor mínimo para $property debe ser ${LIMITE_MIN}.`,
  })
  @Max(LIMITE_MAX, {
    message: `El valor máximo para $property debe ser ${LIMITE_MAX}.`,
  })
  @IsOptional()
  readonly limite: number = LIMITE_MIN

  @ApiPropertyOptional({
    minimum: 1,
    default: 1,
  })
  @Type(() => Number)
  @IsInt()
  @Min(PAGINA_MIN, {
    message: `El valor mínimo para $property debe ser ${PAGINA_MIN}.`,
  })
  @IsOptional()
  readonly pagina: number = PAGINA_MIN

  get saltar(): number {
    return (this.pagina - 1) * this.limite
  }
}
