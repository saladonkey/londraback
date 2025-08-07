import { IsNumberString } from '../../../../common/validation'

export class RegionalesIdDto {
  @IsNumberString()
  id: string
  tipo: string
}
