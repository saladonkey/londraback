import { ApiProperty } from '@nestjs/swagger'
import { IsString } from '../../../common/validation'

export class LoginBasicoDto {
  @ApiProperty()
  @IsString()
  usuario: string

  @ApiProperty()
  @IsString()
  contrasena: string
}

export class AutenticarRespuestaDto {
  @ApiProperty({ example: 'eyJhbGciOi...' })
  access_token: string

  @ApiProperty({ example: '1' })
  id: string
}
