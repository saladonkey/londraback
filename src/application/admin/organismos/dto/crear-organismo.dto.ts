import { ApiProperty } from '@nestjs/swagger'
import { MaxLength } from 'class-validator'
import { LONGITUD_MAXIMA_NOMBRE_ENTIDAD_ORGANISMO } from '../../../../common/constants'

export class CrearOrganismoDto {
  @ApiProperty({
    description: 'Nombre del organismo a crear',
    example:
      'Agencia de Gobierno Electrónico y Tecnologías de Información y Comunicación',
    maxLength: LONGITUD_MAXIMA_NOMBRE_ENTIDAD_ORGANISMO,
  })
  @MaxLength(LONGITUD_MAXIMA_NOMBRE_ENTIDAD_ORGANISMO)
  nombre: string

  @ApiProperty({
    description: 'Sigla del organismo a crear',
    example: 'AGECTIC',
    maxLength: 15,
  })
  @MaxLength(15)
  sigla: string

  @ApiProperty({
    description: 'Id del organismo padre',
    example: '1',
  })
  idOrganismoPadre: string // null

  @ApiProperty({
    description: 'Id de la regional a la que pertenece el organismo',
    example: '1',
  })
  idRegional: string // undefined
}

export class ValidacionesCrearActualizarOrganismoDto {
  nombre: string
  sigla: string
  idRegional: string
  idOrganismoPadre: string | null
}
