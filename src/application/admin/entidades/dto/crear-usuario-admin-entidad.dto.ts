import {
  IsEmail,
  IsNotEmpty,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator'
import { CorreoLista } from '../../../../common/validation'
import { Type } from 'class-transformer'
import { PersonaDto } from '../../../../core/usuario/dto/persona.dto'
export class CrearUsuarioAdminEntidadDto {
  @IsNotEmpty()
  @IsEmail()
  @MinLength(3)
  @MaxLength(100)
  @CorreoLista()
  correoElectronico: string

  @ValidateNested({ each: true })
  @Type(() => PersonaDto)
  persona: PersonaDto
}
