/**
 * PARA EL DOCUMENTO PDF O HTML SE GENERA EL FORMATO DE LA FECHA DE LA SIGUIENTE MANERA DD/MM/YYYY
 * esto se lo realiza en plantilla.service.ts
 */

export type ConfigFormInputFecha = {
  label?: string
  labelHora?: string
  labelFechaInicio?: string
  labelHoraInicio?: string
  labelFechaFin?: string
  labelHoraFin?: string
  requerido: boolean
  tipo: TipoInputFecha
  ancho?: number // 1 2 3 4
}

export type ValorFormInputFecha = {
  fecha?: string //       YYYY-MM-DD
  hora?: string //        HH:mm
  fechaInicio?: string // YYYY-MM-DD
  horaInicio?: string //  HH:mm
  fechaFin?: string //    YYYY-MM-DD
  horaFin?: string //     HH:mm
}

export enum TipoInputFecha {
  // SI SE MODIFICA LOS VALORES VERIFICAR LOS VALORES EN form-input-fecha.ejs
  FECHA_SIMPLE = 'FECHA_SIMPLE',
  FECHA_SIMPLE_CON_HORAS = 'FECHA_SIMPLE_CON_HORAS',
  RANGO_FECHAS = 'RANGO_FECHAS',
  RANGO_FECHAS_CON_HORAS = 'RANGO_FECHAS_CON_HORAS',
}
