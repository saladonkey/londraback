import { ApiProperty } from '@nestjs/swagger'
import {
  IsEnum,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
} from '../../../../common/validation'
import { Type } from 'class-transformer'
import { CodigosRespuestaNidoEnum } from '../../../../common/constants'

export class DatosDocumentoSalidaDto {
  @ApiProperty({
    description: 'Id de la transacción',
    example: 'd4b0d1e5-4c1c-4c0f-8b5d-7e6b0a6b8f5f',
  })
  @IsNotEmpty()
  @MaxLength(36)
  @IsUUID(4, { message: 'Se requiere un valor UUID v4' })
  idTransaccion: string

  @ApiProperty({
    type: 'string',
    description: 'Número de documento de salida',
    example: 'HRE/SEGIP/007/2025',
  })
  @IsNotEmpty()
  @IsString()
  @IsOptional()
  hojaRuta?: string // CITE

  @ApiProperty({
    type: 'string',
    description: 'Fecha de recepción del documento',
    example: '2025-03-25T15:36:09.769Z',
  })
  @IsNotEmpty()
  @IsString()
  @IsOptional()
  fechaRecepcion?: string
}

export class RespuestaDocumentoSalidaDto {
  @ApiProperty({
    type: 'string',
    enum: CodigosRespuestaNidoEnum,
    description: 'Código de respuesta',
    example: CodigosRespuestaNidoEnum.CONSULTA_EXITOSA,
  })
  @IsEnum(CodigosRespuestaNidoEnum)
  codigoRespuesta: CodigosRespuestaNidoEnum

  @ApiProperty({
    type: 'string',
    description: 'Mensaje de respuesta',
    example: 'Documento recibido correctamente',
  })
  @IsString()
  mensaje: string

  @ApiProperty({
    type: DatosDocumentoSalidaDto,
    description: 'Datos del documento',
  })
  @ValidateNested({ each: true })
  @IsObject()
  @Type(() => DatosDocumentoSalidaDto)
  datos: DatosDocumentoSalidaDto
}
