import { ApiProperty } from '@nestjs/swagger'

export class RedesSocialesDto {
  @ApiProperty({
    description: 'ícono SVG',
    example: 'cara-londra',
    required: false,
  })
  iconoSvg?: string

  @ApiProperty({
    description: 'ícono',
    example: 'close',
    required: false,
  })
  icono?: string

  @ApiProperty({
    description: 'Texto asociado a la red social',
    example: 'Facebook',
    required: false,
  })
  texto?: string

  @ApiProperty({
    description: 'Ruta a la red social',
    example: 'https://facebook.com/example',
    required: false,
  })
  ruta?: string

  @ApiProperty({
    description: 'Indica si la red social debe ser oculta',
    example: true,
    required: false,
  })
  ocultar?: boolean
}

export class InfoDto {
  @ApiProperty({
    description: 'URL del ícono SVG',
    example: 'https://example.com/icon.svg',
  })
  iconoSvg: string

  @ApiProperty({
    description: 'Título de la información',
    example: 'Contacto Principal',
  })
  titulo: string

  @ApiProperty({
    description: 'Correo electrónico de contacto',
    example: 'contacto@example.com',
  })
  gmail: string

  @ApiProperty({
    description: 'Lista de redes sociales',
    type: () => RedesSocialesDto,
    isArray: true,
  })
  redesSociales: RedesSocialesDto[]
}

export class DetalleDto {
  @ApiProperty({
    description: 'Título del detalle',
    example: 'Redes Sociales',
  })
  titulo: string

  @ApiProperty({
    description: 'Lista de ítems de redes sociales',
    type: () => RedesSocialesDto,
    isArray: true,
  })
  item: RedesSocialesDto[]
}

export class EntidadContactosDto {
  @ApiProperty({
    description: 'Información general de contacto',
    type: () => InfoDto,
  })
  info: InfoDto

  @ApiProperty({
    description: 'Detalles de contactos',
    type: () => DetalleDto,
    isArray: true,
  })
  detalle: DetalleDto[]
}

export const datosContactosEntidadInicial: EntidadContactosDto = {
  info: {
    titulo: 'Nuestras redes sociales',
    iconoSvg: 'logoLondraAgetic',
    gmail: '@agetic',
    redesSociales: [
      {
        iconoSvg: 'youtube',
        texto: 'YouTube',
        ruta: 'https://www.youtube.com/c/AgeticBolivia',
      },
      {
        iconoSvg: 'facebook',
        texto: 'Facebook',
        ruta: 'https://www.facebook.com/AgeticBoliviaOficial',
      },
      {
        iconoSvg: 'instagram',
        texto: 'Instagram',
        ruta: 'https://www.instagram.com/agetic_bolivia/',
      },
      {
        iconoSvg: 'twitter',
        texto: 'Twitter',
        ruta: 'https://www.x.com/AgeticBolivia',
      },
      {
        iconoSvg: 'correo',
        texto: ' Correo',
        ruta: 'mailto:comunicación@agetic.gob.bo',
      },
    ],
  },
  detalle: [
    {
      titulo: 'Dirección',
      item: [
        {
          icono: 'location_on_sharp',
          texto: `Sopocachi, C. Pedro Salazar 
                    N° 631, esq. Andrés Muñoz
                    Edificio FNDR`,
        },
      ],
    },
    {
      titulo: 'Contáctanos',
      item: [
        {
          iconoSvg: 'whatsapp',
          texto: '+591 63124081',
        },
        {
          icono: 'mail_outline_sharp',
          texto: 'soporte@agetic.gob.bo',
        },
        {
          icono: 'local_phone_sharp',
          texto: '2-2184016',
        },
      ],
    },
    {
      titulo: 'Nosotros',
      item: [
        {
          icono: 'rss_feed_sharp',
          texto: 'Página AGETIC',
          ruta: 'https://www.agetic.gob.bo/',
        },
        {
          icono: 'language_sharp',
          texto: 'Portal Ciudadanía Digital',
          ruta: 'https://ciudadania.demo.gtic.gob.bo/ciudadania',
        },
      ],
    },
  ],
}
