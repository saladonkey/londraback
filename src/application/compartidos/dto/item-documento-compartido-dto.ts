export class ItemDocumentoCompartidoDto {
  id: string
  cite: string
  estado: string
  asunto?: string
  tipo?: string
  compartidoPor: CompartidoPor
  clasificacion?: string
  fechaCreacion: string
}

export class CompartidoPor {
  idUsuario: string
  nombre: string
  cargo: string
  genero?: string
  srcFoto?: string
}
