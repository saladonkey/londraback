import { Transform } from 'class-transformer'

import { IsNotEmpty, IsString } from 'class-validator'

export class CrearProveidoDto {
  @Transform(({ value }) => value.trim())
  @IsNotEmpty()
  @IsString()
  proveido: string
}
