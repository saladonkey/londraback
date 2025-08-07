import {
  HttpException,
  HttpStatus,
  Injectable,
  RequestTimeoutException,
} from '@nestjs/common'
import { catchError, map, timeout } from 'rxjs/operators'
import dayjs from 'dayjs'
import { AxiosRequestConfig } from 'axios'
import { PersonaDto } from '../../../usuario/dto/persona.dto'
import { HttpService } from '@nestjs/axios'
import { firstValueFrom, throwError, TimeoutError } from 'rxjs'
import { BaseService } from '../../../../common/base'
import { TipoDocumento } from '../../../../common/constants'
import { BaseException } from '../../../logger'

// Respuestas códigos SEGIP
enum CodigoResSegipEnum {
  NO_PROCESADO = '0', // No se realizo la búsqueda
  NO_ENCONTRADO = '1', // No se encontró el registro [persona o documento]
  ENCONTRADO = '2', // Encontrado
  MULTIPLICIDAD = '3', // Se encontró más de un registro [persona o documento]
  OBSERVADO = '4', // Registro con observación
}

// Respuestas códigos datos contrastación
enum EstadosDatosEnum {
  NO_CORRESPONDE = 0, // Dato no coincide
  // CORRESPONDE = 1, // Dato coincide
  // NO_VERIFICADO = 2, // Dato no verificado
}

const TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS = Number(
  process.env.IOP_SEGIP_TIMEOUT_EN_SEGUNDOS || '7'
)

@Injectable()
export class SegipService extends BaseService {
  constructor(private readonly httpService: HttpService) {
    super()
  }

  /**
   * @title Contrastación
   * @description Método para verificar si la información de una persona coincide con un registro en el SEGIP
   * @param datosPersona Objeto de datos con la información de la persona
   * @param retornarPrimerError Bandera para retornar solo el primer error en contrastación
   */
  async contrastar(datosPersona: PersonaDto, retornarPrimerError = true) {
    try {
      const tipoDocumento = datosPersona.tipoDocumento
      const method = 'GET'
      const url = '/v2/personas/contrastacion'
      const requestOptions: AxiosRequestConfig<unknown> = {
        method,
        url,
        params: {
          tipo_persona:
            tipoDocumento && tipoDocumento === TipoDocumento.CIE ? 2 : 1,
          lista_campo: JSON.stringify(this.armarDatosPersona(datosPersona)),
        },
      }
      this.logger.auditInfo('segip', `LONDRA -> SEGIP - ${method} ${url}`, {
        baseURL: this.httpService.axiosRef.defaults.baseURL,
        requestOptions,
      })
      const respuesta = await firstValueFrom(
        this.httpService.request(requestOptions).pipe(
          timeout(TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS * 1000),
          catchError((err) => {
            this.logger.auditError('segip', 'error', {
              error: err.toString(),
            })
            if (err instanceof TimeoutError) {
              const mensaje = `La solicitud está demorando demasiado`
              return throwError(() => new RequestTimeoutException(mensaje))
            }
            return throwError(() => err)
          }),
          map((response) => {
            this.logger.auditInfo(
              'segip',
              `response: ${response.status} ${response.statusText}`,
              { responseBody: response.data }
            )
            return response.data
          })
        )
      )

      const resultado = respuesta.ConsultaDatoPersonaContrastacionResult

      if (!resultado) {
        return Promise.reject(Error('Error en conexión con servicio'))
      }

      if (
        resultado.CodigoRespuesta !== CodigoResSegipEnum.ENCONTRADO &&
        [
          CodigoResSegipEnum.NO_PROCESADO,
          CodigoResSegipEnum.NO_ENCONTRADO,
          CodigoResSegipEnum.MULTIPLICIDAD,
          CodigoResSegipEnum.OBSERVADO,
        ].includes(resultado.CodigoRespuesta)
      ) {
        return this.armarRespuesta(false, resultado.DescripcionRespuesta)
      }

      const datosRespuesta = JSON.parse(resultado.ContrastacionEnFormatoJson)

      const observaciones = this.procesarRespuesta(
        datosRespuesta,
        retornarPrimerError
      )

      const exito = observaciones.length === 0

      const mensaje = exito
        ? resultado.DescripcionRespuesta
        : `No coincide ${observaciones.join(', ')}`

      return this.armarRespuesta(exito, mensaje)
    } catch (error) {
      const httpStatus =
        error instanceof HttpException
          ? error.getStatus()
          : error.response?.status

      // ES POSIBLE QUE EXISTA UN TIMEOUT
      // Se envía un error de tipo 412 porque el front al recibir un error de tipo 408 intenta hacer
      // otra petición y puede ocasionar comportamientos inesperados.
      if (httpStatus === HttpStatus.REQUEST_TIMEOUT) {
        const mensaje =
          'SEGIP - CONTRASTACIÓN :: La solicitud está demorando demasiado'
        const causa = `Se superó el tiempo máximo de espera (${TIEMPO_MAXIMO_ESPERA_EN_SEGUNDOS} seg)`
        this.logger.auditWarn('segip', mensaje, { causa, error })
        throw new BaseException(error, {
          mensaje,
          causa,
          httpStatus: HttpStatus.PRECONDITION_FAILED,
        })
      }

      const causa = error.toString()
      const mensaje = `Ocurrió un problema al contrastar los datos de la persona`
      this.logger.auditError('segip', mensaje, { causa, error })
      throw new BaseException(error, {
        mensaje: `SEGIP - CONTRASTACIÓN :: ${mensaje}`,
        httpStatus: HttpStatus.PRECONDITION_FAILED,
      })
    }
  }

  armarDatosPersona(datosPersona: PersonaDto) {
    const datosCampos = {
      Complemento: '',
      NumeroDocumento: datosPersona.nroDocumento,
      Nombres: datosPersona.nombres,
      PrimerApellido: datosPersona.primerApellido || '--',
      SegundoApellido: datosPersona.segundoApellido || '--',
      FechaNacimiento: dayjs(datosPersona.fechaNacimiento).format('DD/MM/YYYY'),
    }
    if (datosPersona.nroDocumento.includes('-')) {
      datosCampos.NumeroDocumento =
        datosPersona.nroDocumento.split('-').shift() ?? ''
      datosCampos.Complemento = datosPersona.nroDocumento.split('-').pop() ?? ''
    }
    return datosCampos
  }

  procesarRespuesta(respuesta, retornarPrimerError) {
    const datosIncorrectos: Array<string> = []
    if (respuesta?.NumeroDocumento === EstadosDatosEnum.NO_CORRESPONDE) {
      datosIncorrectos.push('Número de documento')
    }
    if (respuesta?.Complemento === EstadosDatosEnum.NO_CORRESPONDE) {
      datosIncorrectos.push('Complemento')
    }
    if (respuesta?.Nombres === EstadosDatosEnum.NO_CORRESPONDE) {
      datosIncorrectos.push('Nombre(s)')
    }
    if (respuesta?.PrimerApellido === EstadosDatosEnum.NO_CORRESPONDE) {
      datosIncorrectos.push('Primer Apellido')
    }
    if (respuesta?.SegundoApellido === EstadosDatosEnum.NO_CORRESPONDE) {
      datosIncorrectos.push('Segundo Apellido')
    }
    if (respuesta?.FechaNacimiento === EstadosDatosEnum.NO_CORRESPONDE) {
      datosIncorrectos.push('Fecha de Nacimiento')
    }
    if (datosIncorrectos.length > 0) {
      this.logger.auditWarn('segip', 'No coincide', { datosIncorrectos })
      return retornarPrimerError ? [datosIncorrectos[0]] : datosIncorrectos
    }
    return []
  }

  armarRespuesta(
    exito: boolean,
    mensaje: string
  ): { finalizado: boolean; mensaje: string } {
    return {
      finalizado: exito,
      mensaje: `Servicio Segip: ${mensaje}`,
    }
  }
}
