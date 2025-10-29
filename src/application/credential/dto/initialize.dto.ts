import { Type } from 'class-transformer'
import {
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateIf,
  IsEmail,
  ValidateNested,
  IsNumberString,
  IsEnum,
} from 'class-validator'
import { Genero, TipoDocumento } from '../../../common/constants'
import { TipoInstancia } from '../../admin/entidades/constant'
import { NroDocumento } from '../../../common/validation/nro-documento.validator'
import { NombreApellido } from '../../../common/validation/nombre-apellido.validator'
import { CorreoLista } from '../../../common/validation'

// DTO para Administrador - JSON PLANO SIN SEPARAR PERSONA
export class AdministradorInitializeDto {
  @IsNotEmpty({ message: 'El número de documento es obligatorio' })
  @NroDocumento()
  nroDocumento: string

  @IsNotEmpty({ message: 'El tipo de documento es obligatorio' })
  @IsEnum(TipoDocumento, {
    message: `El tipo de documento debe ser alguno de los siguientes valores: ${Object.values(TipoDocumento).join(', ')}`,
  })
  tipoDocumento: TipoDocumento

  @IsNotEmpty({ message: 'Los nombres son obligatorios' })
  @NombreApellido()
  nombres: string

  @IsOptional()
  @ValidateIf((o) => !o.segundoApellido, {
    message: 'Se requiere al menos el primer apellido o segundo apellido',
  })
  @NombreApellido()
  primerApellido?: string

  @IsOptional()
  @ValidateIf((o) => !o.primerApellido, {
    message: 'Se requiere al menos el primer apellido o segundo apellido',
  })
  @NombreApellido()
  segundoApellido?: string

  @IsDateString(
    {},
    { message: 'La fecha de nacimiento debe tener formato válido (YYYY-MM-DD)' }
  )
  fechaNacimiento: Date

  @IsEnum(Genero, {
    message: `El género debe ser alguno de los siguientes valores: ${Object.values(Genero).join(', ')}`,
  })
  genero: Genero

  @IsEmail({}, { message: 'Debe proporcionar un correo electrónico válido' })
  @IsNotEmpty({ message: 'El correo electrónico es obligatorio' })
  @CorreoLista()
  correoElectronico: string

  @IsString({ message: 'El teléfono debe ser una cadena de texto' })
  @IsOptional()
  telefono?: string
}

// DTO para Entidad - CORREGIDO PARA USAR idEntidad EN VEZ DE id
export class EntidadInitializeDto {
  @IsNumberString(
    {},
    { message: 'El ID de entidad debe ser una cadena numérica' }
  )
  @IsNotEmpty({ message: 'El ID de entidad es obligatorio' })
  idEntidad: string

  @IsEnum(TipoInstancia, {
    message: `El tipo debe ser alguno de los siguientes valores: ${Object.values(TipoInstancia).join(', ')}`,
  })
  tipo: TipoInstancia

  @IsString({ message: 'El color tema debe ser una cadena de texto' })
  @IsOptional()
  colorTema?: string
}

// DTO Principal para el comando (ya no se usa pero se mantiene para compatibilidad)
export class InitializationInputDto {
  @ValidateNested({ message: 'Los datos de la entidad son inválidos' })
  @Type(() => EntidadInitializeDto)
  entidad: EntidadInitializeDto

  @ValidateNested({ message: 'Los datos del administrador son inválidos' })
  @Type(() => AdministradorInitializeDto)
  administrador: AdministradorInitializeDto
}
