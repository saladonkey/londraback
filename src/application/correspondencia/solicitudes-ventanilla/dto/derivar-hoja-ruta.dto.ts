import { ApiProperty } from '@nestjs/swagger'
import {
  IsNotEmpty,
  IsOptional,
  ValidateNested,
} from '../../../../common/validation'
import { IsDateString, MaxLength, MinLength } from 'class-validator'
import { TipoDerivacion } from '../../derivaciones/dto/derivar-hoja-ruta.dto'
import {
  ParamPrioridadDerivacion,
  ParamTipoParticipanteHR,
} from '../../../../common/constants/parametro.enum'
import { ReferenciaCreateDto } from '../../../componentes/referencia/dto/referencia.dto'
import { Type } from 'class-transformer'
import { TipoParticipanteDto } from '../../bandeja-documentos/dto'

export class DestinatarioDerivacionDto {
  @ApiProperty({
    example: '1',
    description: 'Id del destinatario',
  })
  idUsuario: string | null

  @ApiProperty({
    example: 'VENTANILLA',
    description: 'Tipo de participante',
  })
  tipo: ParamTipoParticipanteHR

  @ApiProperty({
    example: '1',
    description: 'Id del destinatario',
  })
  idTipo: string

  @ApiProperty({
    description: 'Tipo de asignación interino del cargo del usuario.',
    example: true,
  })
  cargoInterino?: boolean

  @ApiProperty({
    example: 'Ventanilla 1',
    description: 'Nombre del destinatario',
  })
  nombre: string

  @ApiProperty({
    example: 'Ventanilla',
    description: 'Asignación del destinatario',
  })
  titulo: string

  @ApiProperty({
    example: 'fotodeperfildeusuario.png',
    description: 'Url de la foto de perfil del usuario si corresponde',
  })
  fotoPerfil?: string | null

  @ApiProperty({
    example: 'M o F',
    description: 'Genero del usuario si corresponde',
  })
  genero?: string | null
}

export class DerivacionesDto {
  @ValidateNested({ each: true })
  @Type(() => DestinatarioDerivacionDto)
  destinatario: DestinatarioDerivacionDto

  @ApiProperty({ example: '2024-04-05' })
  @IsOptional()
  @IsDateString(
    { strict: true, strictSeparator: true },
    { message: 'La fecha debe estar en formato YYYY/MM/DD' }
  )
  plazoAtencion?: string

  @ApiProperty({
    example: 'ORIGINAL',
    description: 'Tipo de derivación',
  })
  tipoDerivacion: TipoDerivacion

  @ApiProperty({
    example: 'Atención urgente.',
    description: 'Proveído de la derivación.',
  })
  @MinLength(3, { message: 'El proveído debe tener al menos 3 caracteres.' })
  @MaxLength(120, {
    message: 'El proveído no puede exceder los 120 caracteres.',
  })
  proveido: string

  @ApiProperty({
    example: 'URGENTE',
    description: 'Prioridad de la derivación.',
  })
  prioridad?: ParamPrioridadDerivacion

  @ApiProperty({
    example: 'Derivar a la ventanilla 1',
    description: 'Otro proveído de la derivación.',
  })
  otroProveido?: string

  @ApiProperty({
    example: '1',
    description: 'Id del documento principal',
  })
  idDocumentoPrincipal?: string
}

export class DerivarHojaRutaDto extends TipoParticipanteDto {
  @ApiProperty({
    example: ['1'],
    description: 'Ids de las referencias de la solicitud',
  })
  @IsOptional()
  @Type(() => ReferenciaCreateDto)
  @ValidateNested({ each: true })
  referencias?: ReferenciaCreateDto[]

  @ApiProperty({
    description: 'Derivaciones de la solicitud',
  })
  @IsNotEmpty()
  @Type(() => DerivacionesDto)
  @ValidateNested({ each: true })
  derivaciones: Array<DerivacionesDto>
}
