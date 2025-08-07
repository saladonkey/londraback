export class UsuarioCompartidoItemDto {
  idUsuario: string
  nombre: string
  cargo: string
  fechaExpiracion: string | null // Formato: YYYY-MM-DD
  genero: string | null // 'M' | 'F'
  fechaPermiso: string // Formato: YYYY-MM-DD
  srcFoto: string | null
  usuarioAsignacion: {
    nombre: string
    cargo: string
    genero: string | null
    srcFoto: string | null
  }
}

export class ParticipanteCompartidoDto {
  idUsuario: string | null
  nombre: string // titulo
  cargo: string // subtitulo
  fechaExpiracion: string | null
  genero: string | null
  tipoParticipante: string // labelAgrupacion
  srcFoto: string | null
}

export class DocumentoCompartidoDetalleDto {
  usuariosCompartidos: UsuarioCompartidoItemDto[]
  participantes: ParticipanteCompartidoDto[]
  configuracionCompartir: {
    participanteDe: boolean
    participanteVia: boolean
    participantePara: boolean
  }
  puedeCompartir: boolean
  esPropietario: boolean
}

export class HojaRutaCompartidaDetalleDto {
  usuariosCompartidos: UsuarioCompartidoItemDto[]
  participantes: ParticipanteCompartidoDto[]
  puedeCompartir: boolean
}
