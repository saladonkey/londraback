export type ValorListaContactoType = {
  items: ItemListaContactosType[]
}

export const CamposRequeridos: Array<keyof ItemListaContactosType> = [
  'id',
  'nombre',
  'nombreEntidad',
  'cargo',
  'direccion',
  'idEntidadGobBo',
]

export type ItemListaContactosType = {
  id: string
  nombre: string
  nombreEntidad: string
  cargo: string
  direccion: string
  idEntidadGobBo: string
}
