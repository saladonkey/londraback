export enum TextSizeTitulo {
  SMALL = '16px',
  MEDIUM = '20px',
  LARGE = '24px',
}

export enum TextPositionTitulo {
  LEFT = 'left',
  CENTER = 'center',
  RIGHT = 'right',
}

export enum TextWeightTitulo {
  NORMAL = 'normal',
  BOLD = 'bold',
}

export type ConfigTitulo = {
  textSize: TextSizeTitulo
  textWeight: TextWeightTitulo
  position: TextPositionTitulo
  titulo: string
}
