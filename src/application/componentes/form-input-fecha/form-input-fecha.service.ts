import { Injectable, PreconditionFailedException } from '@nestjs/common'
import { BaseService } from '../../../common/base'
import {
  ConfigFormInputFecha,
  TipoInputFecha,
  ValorFormInputFecha,
} from './types'
import dayjs from 'dayjs'

@Injectable()
export class FormInputFechaService extends BaseService {
  constructor() {
    super()
  }

  armarFecha(
    config: ConfigFormInputFecha,
    valorComp: ValorFormInputFecha,
    verificarCompRequerido: boolean
  ): ValorFormInputFecha {
    switch (config.tipo) {
      case TipoInputFecha.FECHA_SIMPLE_CON_HORAS:
      case TipoInputFecha.FECHA_SIMPLE: {
        if (
          verificarCompRequerido &&
          config.requerido &&
          (!valorComp || !valorComp.fecha)
        ) {
          throw new PreconditionFailedException(
            `La fecha ${config.label ? config.label : ''} es requerida`
          )
        }

        if (valorComp && valorComp.fecha) {
          const fechaValida = this.validarFecha(valorComp.fecha)
          if (!fechaValida) {
            throw new PreconditionFailedException(
              `La fecha ${config.label || ''} no tiene el formato correcto`
            )
          }

          if (config.tipo === TipoInputFecha.FECHA_SIMPLE_CON_HORAS) {
            const valorHora = valorComp.hora
            if (!valorHora && verificarCompRequerido && config.requerido) {
              throw new PreconditionFailedException(`La hora es requerida`)
            }
            if (valorHora && !this.verificarFormatoHora(valorHora)) {
              throw new PreconditionFailedException(
                `La hora ${config.label || ''} no tiene el formato correcto`
              )
            }
            valorComp.hora = valorHora
          }

          valorComp.fecha = this.armarValorFecha(valorComp.fecha)
          valorComp.fechaInicio = undefined
          valorComp.fechaFin = undefined
        }
        break
      }
      case TipoInputFecha.RANGO_FECHAS_CON_HORAS:
      case TipoInputFecha.RANGO_FECHAS: {
        if (!valorComp) return valorComp
        if (
          (!valorComp || !valorComp.fechaInicio || !valorComp.fechaFin) &&
          verificarCompRequerido &&
          config.requerido
        ) {
          throw new PreconditionFailedException(
            `Las fechas ${config.labelFechaInicio || ''}  ${config.labelFechaFin ? `y ${config.labelFechaFin}` : ''} son requeridas`
          )
        }

        if (valorComp.fechaInicio) {
          if (!this.validarFecha(valorComp.fechaInicio)) {
            throw new PreconditionFailedException(
              `Las fechas ${config.labelFechaInicio || ''} no tienen el formato correcto`
            )
          }
        }

        if (valorComp.fechaFin) {
          if (!this.validarFecha(valorComp.fechaFin)) {
            throw new PreconditionFailedException(
              `Las fechas ${config.labelFechaFin || ''} no tienen el formato correcto`
            )
          }
        }

        if (
          valorComp.fechaInicio &&
          !valorComp.fechaFin &&
          verificarCompRequerido
        ) {
          throw new PreconditionFailedException(
            `La fecha ${config.labelFechaFin || ''} es requerida`
          )
        }

        if (valorComp && valorComp.fechaInicio && valorComp.fechaFin) {
          // ARMAMOS LA FECHA CON LA FECHA MAS SI EL VALOR DE LA HORA EXISTE
          const fechaYHoraInicio =
            valorComp.fechaInicio + valorComp.horaInicio || ''
          const fechaYHoraFin = valorComp.fechaFin + valorComp.horaFin || ''

          // VERIFICAMOS QUE LA FECHA DE INICIO SEA MENOR A LA FECHA DE FIN
          if (dayjs(fechaYHoraInicio).isAfter(dayjs(fechaYHoraFin))) {
            throw new PreconditionFailedException(
              `La fecha ${config.labelFechaInicio || ''} de inicio debe ser menor a la fecha de fin ${config.labelFechaFin || ''}`
            )
          }

          valorComp.fechaInicio = this.armarValorFecha(valorComp.fechaInicio)
          valorComp.fechaFin = this.armarValorFecha(valorComp.fechaFin)
          valorComp.fecha = undefined
        }

        if (
          config.tipo === TipoInputFecha.RANGO_FECHAS_CON_HORAS &&
          valorComp.fechaInicio &&
          valorComp.fechaFin
        ) {
          if (
            !valorComp.horaInicio &&
            verificarCompRequerido &&
            config.requerido
          ) {
            throw new PreconditionFailedException(
              `La hora de inicio ${config.labelFechaInicio || ''} es requerida`
            )
          }

          if (
            valorComp.horaInicio &&
            !this.verificarFormatoHora(valorComp.horaInicio)
          ) {
            throw new PreconditionFailedException(
              `La hora ${config.labelFechaInicio || ''} de inicio no tiene el formato correcto`
            )
          }

          if (
            !valorComp.horaFin &&
            verificarCompRequerido &&
            config.requerido
          ) {
            throw new PreconditionFailedException(
              `La hora de fin ${config.labelFechaFin || ''} es requerida`
            )
          }

          if (
            valorComp.horaFin &&
            !this.verificarFormatoHora(valorComp.horaFin)
          ) {
            throw new PreconditionFailedException(
              `La hora ${config.labelFechaFin || ''} de fin no tiene el formato correcto`
            )
          }
        }

        break
      }
    }
    return valorComp
  }

  private validarFecha(fecha: string): boolean {
    const fechaValida = dayjs(fecha).isValid()

    if (!fechaValida) {
      return false
    }

    const regex = new RegExp(
      /^\d{4}\/(0[1-9]|1[0-2])\/(0[1-9]|[12][0-9]|3[01])$/
    )
    return regex.test(dayjs(fecha).format('YYYY/MM/DD'))
  }

  private verificarFormatoHora(hora: string): boolean {
    const regex = new RegExp(/^(0[0-9]|1[0-9]|2[0-3]):[0-5][0-9]$/)
    return regex.test(hora)
  }

  private armarValorFecha(fecha: string) {
    return dayjs(fecha).format('YYYY-MM-DD')
  }
}
