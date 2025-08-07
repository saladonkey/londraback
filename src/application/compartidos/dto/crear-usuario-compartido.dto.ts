export class CrearUsuarioCompartidoParaDocumentoDto {
  usuarios: CrearUsuarioCompartidoParaDocumentoItem[]
}

export class CrearUsuarioCompartidoParaDocumentoItem {
  id: string // id_documento

  /**
   * Formato YYYY-MM-DD
   */
  fechaExpiracion: string | null
}

export class CrearUsuarioCompartidoParaHojaRutaDto {
  usuarios: CrearUsuarioCompartidoParaHojaRutaItem[]
}

export class CrearUsuarioCompartidoParaHojaRutaItem {
  id: string // id_hoja_ruta

  /**
   * Formato YYYY-MM-DD
   */
  fechaExpiracion: string | null
}
