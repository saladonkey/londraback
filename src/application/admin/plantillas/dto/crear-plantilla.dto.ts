import { ApiProperty } from '@nestjs/swagger'
import {
  ParamTipoPlantilla,
  ParamValidezLegal,
} from '../../../../common/constants/parametro.enum'
import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  Length,
  MaxLength,
  MinLength,
  ValidateNested,
} from '../../../../common/validation'
import { EtiquetaComponente } from '../../../componentes'
import { Type } from 'class-transformer'
import { OrientacionPaginaEnum, TamanioPaginaEnum } from '../constant'

export class CrearComponenteDto {
  @ApiProperty({
    example: '1',
    description: 'Etiqueta del componente',
  })
  @IsNotEmpty()
  etiqueta: EtiquetaComponente

  @ApiProperty({
    example: {},
    description: 'Configuración del componente',
  })
  config: object

  @ApiProperty({
    example: 1,
    description: 'Posición del componente',
  })
  @IsNotEmpty()
  posicion: number
}

export class ConfigPaginaDto {
  @ApiProperty({
    example: OrientacionPaginaEnum.PORTRAIT,
    description: 'Orientación de la página',
    required: true,
  })
  @IsEnum(OrientacionPaginaEnum)
  orientacion: OrientacionPaginaEnum

  @ApiProperty({
    example: TamanioPaginaEnum.LETTER,
    description: 'Tamaño de la página',
    required: true,
  })
  @IsEnum(TamanioPaginaEnum)
  tamanio: TamanioPaginaEnum

  @ApiProperty({
    example: 1.5,
    description: 'Margen superior de la página (cm)',
    required: true,
  })
  @IsNumber()
  margenSuperior: number

  @ApiProperty({
    example: 1.5,
    description: 'Margen inferior de la página (cm)',
    required: true,
  })
  @IsNumber()
  margenInferior: number

  @ApiProperty({
    example: 1.5,
    description: 'Margen izquierdo de la página (cm)',
    required: true,
  })
  @IsNumber()
  margenIzquierdo: number

  @ApiProperty({
    example: 1.5,
    description: 'Margen derecho de la página (cm)',
    required: true,
  })
  @IsNumber()
  margenDerecho: number
}

export class CrearPlantillaDto {
  id: string

  @ApiProperty({
    example: 'NI',
    description: 'Tipo de plantilla',
  })
  tipo: ParamTipoPlantilla

  @ApiProperty({
    example: 'Nota Interna',
    description: 'Nombre del tipo de documento',
  })
  @IsNotEmpty()
  @Length(3, 75)
  @MinLength(3)
  @MaxLength(75)
  nombre: string

  @ApiProperty({
    example: 'NI',
    description: 'Sigla del tipo de documento',
  })
  @IsNotEmpty()
  @Length(2, 15)
  @MinLength(2)
  @MaxLength(15)
  sigla: string

  @ApiProperty({
    example: ParamValidezLegal.CIUDADANIA_DIGITAL,
    description: 'Validez legal',
  })
  validezLegal: ParamValidezLegal

  @ApiProperty({
    example: true,
    description: 'Indica si permite múltiples participantes de tipo PARA',
  })
  multiplesPara: boolean

  @IsArray()
  @Type(() => CrearComponenteDto) // para validar con el dto
  @ValidateNested({ each: true })
  componentes: CrearComponenteDto[]

  @Type(() => ConfigPaginaDto)
  @IsOptional()
  configPagina: ConfigPaginaDto | null
}

export class ActualizarPlantillaDto {
  id: string

  @ApiProperty({
    example: 'NI',
    description: 'Tipo de plantilla',
  })
  tipo: ParamTipoPlantilla

  @ApiProperty({
    example: 'Nota Interna',
    description: 'Nombre del tipo de documento',
  })
  @Length(3, 75)
  @MinLength(3)
  @MaxLength(75)
  nombre: string

  @ApiProperty({
    example: ParamValidezLegal.CIUDADANIA_DIGITAL,
    description: 'Validez legal',
  })
  validezLegal: ParamValidezLegal

  @ApiProperty({
    example: true,
    description: 'Indica si permite múltiples participantes de tipo PARA',
  })
  multiplesPara: boolean

  @IsArray()
  @Type(() => CrearComponenteDto) // para validar con el dto
  @ValidateNested({ each: true })
  componentes: CrearComponenteDto[]

  @ApiProperty({
    example: 'NI',
    description: 'Sigla del tipo de documento',
  })
  @IsOptional()
  @IsNotEmpty()
  @Length(2, 15)
  @MinLength(2)
  @MaxLength(15)
  sigla?: string

  @Type(() => ConfigPaginaDto)
  @ValidateNested({ each: true })
  @IsOptional()
  configPagina: ConfigPaginaDto | null
}

export class DatosGenerarHashPlantilla {
  componentes: {
    etiqueta: EtiquetaComponente
    config: object
    posicion: number
    contenidoEJS?: string
  }[]
  tipo: ParamTipoPlantilla
  nombre: string
  sigla: string
  validezLegal: ParamValidezLegal
  multiplesPara: boolean
  configPagina: ConfigPaginaDto | null
}
