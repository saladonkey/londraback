import { CompartidoPor } from './item-documento-compartido-dto'

export class ItemHojaRutaCompartidaDto {
  id: string
  cite: string
  estado: string
  asunto?: string
  compartidoPor: CompartidoPor
  clasificacion?: string
  fechaCreacion: string
}
