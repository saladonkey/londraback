import { ApiProperty } from '@nestjs/swagger'

export class ListarSolicitudTransferenciaDto {
  @ApiProperty({ example: '1' })
  idParticipante: string

  @ApiProperty({ example: '1' })
  idUsuario: string | null

  @ApiProperty({ example: '1' })
  idHojaRuta: string

  @ApiProperty({
    example: 'Solicitud de trabajo',
    description: 'Asunto de la hoja de ruta.',
  })
  asuntoHojaRuta: string

  @ApiProperty({ example: '1' })
  idCite: string

  @ApiProperty({ example: 'AGETIC/HRE/2024' })
  cite: string
}

export class FiltroListaDestinatariosDto {
  @ApiProperty({ example: '1' })
  idRolDestinatario: string
}
