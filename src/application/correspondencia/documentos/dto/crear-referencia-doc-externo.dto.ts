export class CrearReferenciaDocExternoDto {
  idDocumento: string
  datosDocExterno: {
    id: string
    cite: string
    fecha: string // Formato YYYY-MM-DD
    asunto: string
  }
}
