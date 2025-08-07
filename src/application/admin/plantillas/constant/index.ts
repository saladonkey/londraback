// Documentos
export enum EstadoComponentePlantilla {
  ACTIVO = 'ACTIVO',
  INACTIVO = 'INACTIVO',
}

// Plantillas
export enum EstadoPlantilla {
  PUBLICADO = 'PUBLICADO',
  DESPUBLICADO = 'DESPUBLICADO',
  BORRADOR = 'BORRADOR',
}

// Componentes
export enum EstadoComponente {
  ACTIVO = 'ACTIVO',
  INACTIVO = 'INACTIVO',
}

export type DatoJSON = {
  tipo: 'string' | 'number' | 'boolean' | 'object'
  valor: string | number | boolean | object
}

// ComponentePlantilla
export type ConfigComponenteJSON = object

export enum OrientacionPaginaEnum {
  PORTRAIT = 'Portrait',
  LANDSCAPE = 'Landscape',
}

export enum TamanioPaginaEnum {
  A4 = 'A4',
  A3 = 'A3',
  A5 = 'A5',
  LEGAL = 'Legal',
  LETTER = 'Letter',
}

export type ConfigPaginaJSON = {
  orientacion: OrientacionPaginaEnum
  tamanio: TamanioPaginaEnum
  margenIzquierdo: number
  margenDerecho: number
  margenSuperior: number
  margenInferior: number
}

export const DEFAULT_PAGE_CONFIG: ConfigPaginaJSON = {
  orientacion: OrientacionPaginaEnum.PORTRAIT,
  tamanio: TamanioPaginaEnum.LETTER,
  margenSuperior: 5,
  margenInferior: 3,
  margenIzquierdo: 1.5,
  margenDerecho: 1.5,
}
