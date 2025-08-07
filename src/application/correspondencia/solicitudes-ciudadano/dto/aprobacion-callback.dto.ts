import { IsNotEmpty, IsOptional } from '../../../../common/validation'
import { ApiProperty } from '@nestjs/swagger'
import { EstadoFirmaAprobDocumento } from '../../aprobaciones-firmas/constant'
import { ParamValidezLegal } from '../../../../common/constants/parametro.enum'
import { TipoArchivo } from '../../documentos/constant'

export class NotificacionMultipleDto {
  @ApiProperty()
  @IsNotEmpty()
  aceptado: string

  @ApiProperty()
  @IsNotEmpty()
  verificado: string

  @ApiProperty()
  @IsNotEmpty()
  uuidSolicitud: string

  @ApiProperty()
  @IsNotEmpty()
  nroDocumento: string

  @ApiProperty()
  @IsNotEmpty()
  fechaHoraSolicitud: string

  @ApiProperty()
  @IsNotEmpty()
  documentos: NotificacionDocumentoDto[]
}

export class NotificacionDocumentoDto {
  @ApiProperty()
  @IsNotEmpty()
  introducido: string

  @ApiProperty()
  @IsNotEmpty()
  mensaje: string

  @ApiProperty()
  @IsNotEmpty()
  hashDatos: string

  @ApiProperty()
  @IsNotEmpty()
  uuidDocumento: string

  @ApiProperty()
  @IsOptional()
  transactionId: string

  @ApiProperty()
  @IsOptional()
  codigoOperacion: string
}

export class DatosSolicitudAprobacion {
  id: string
  estado: EstadoFirmaAprobDocumento
  validezLegal: ParamValidezLegal
  idDocumento: string
  tipoArchivo: TipoArchivo
  fechaModificacionDocumento: string
}
