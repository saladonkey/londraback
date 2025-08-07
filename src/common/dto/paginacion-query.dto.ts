import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Expose, Type } from 'class-transformer'
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
} from '../validation'
import { Order } from '../constants'
import { RealizarAccionComo } from '../../application/correspondencia/hojas-ruta/constant'

export const LIMITE_MIN = 1
export const LIMITE_MAX = 50
export const PAGINA_MIN = 1

export class PaginacionQueryDto {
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

  @ApiPropertyOptional()
  @IsNotEmpty()
  @IsOptional()
  @IsString()
  readonly filtro?: string

  @ApiPropertyOptional()
  @Expose({ name: 'orden' })
  @IsOptional()
  @IsString()
  readonly ordenRaw?: string

  @ApiProperty({
    enum: RealizarAccionComo,
    description: 'Indica el cargo con el que se está realizando esta acción',
  })
  @IsEnum(RealizarAccionComo)
  @IsOptional()
  realizarAccionComo?: RealizarAccionComo

  get descendente() {
    return this.ordenRaw?.startsWith('-')
  }

  get orden() {
    return !this.ordenRaw
      ? undefined
      : this.descendente
        ? this.ordenRaw.substring(1)
        : this.ordenRaw
  }

  get sentido() {
    return this.descendente ? Order.DESC : Order.ASC
  }

  get saltar(): number {
    return (this.pagina - 1) * this.limite
  }
}

export class ListaPrioriodadDerivacionDto {
  @ApiProperty({
    example: '1',
    description: 'Id de la hoja de ruta',
  })
  key: string

  @ApiProperty({
    example: 'AGETIC-2021-0001',
    description: 'Cite generado para la hoja de ruta',
  })
  value: string

  @ApiProperty({
    example: 'AGETIC-2021-0001',
    description: 'Cite generado para la hoja de ruta',
  })
  label: string

  @ApiProperty({
    example: 'AGETIC-2021-0001',
    description: 'Cite generado para la hoja de ruta',
  })
  descripcion: string
}
