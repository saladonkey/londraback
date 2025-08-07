import { ApiProperty } from '@nestjs/swagger'
import { TipoPermisosDerivacionEnum } from '../constant'

export class FiltrosListarArbolPermisosDerivacionDto {
  @ApiProperty({ example: '1', name: 'idOrigen' })
  idOrigen: string

  @ApiProperty({ example: 'UNIDADES', name: 'tipoOrigen' })
  tipoOrigen: TipoPermisosDerivacionEnum
}
