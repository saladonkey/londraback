import { ExternalServiceException } from '../../common/exceptions'
import { Method } from './constants'
import { request } from './tools'
import {
  ConsultaConfig,
  RequestFilters,
  RequestResult,
  ResultadoPeticion,
} from './types'
import FormData from 'form-data'
import fs from 'fs'

export class Consulta<BodyDto, QueryDto, ParamsDto, ResponseDto> {
  method: Method
  url: string
  body?: BodyDto | null
  query?: QueryDto | null
  params?: ParamsDto | null
  formData?: RequestFilters | null
  formFiles?: RequestFilters | null

  async peticion(
    params: ConsultaConfig<BodyDto>,
    session: {
      getHeaders: () => object
      getWarnTime: () => number
      getErrTime: () => number
    }
  ): Promise<ResultadoPeticion<ResponseDto>> {
    let resourcePath = params.url
    Object.entries(params.params || {}).forEach(([k, v]) => {
      resourcePath = resourcePath.replace(`:${k}`, encodeURIComponent(v))
    })
    const url = resourcePath

    let requestResult: RequestResult

    if (params.formData) {
      const data = new FormData()

      Object.entries(params.formData || {}).forEach(([key, value]) => {
        data.append(key, String(value))
      })

      Object.entries(params.formFiles || {}).forEach(([key, value]) => {
        value.forEach((itemValue) => {
          data.append(key, fs.createReadStream(`${itemValue}`))
        })
      })

      const headers = Object.assign(session.getHeaders(), data.getHeaders())

      requestResult = await request(
        {
          baseURL: params.baseUrl,
          headers,
          method: params.method,
          url,
          params: params.query,
          data,
        },
        {
          warnTime: session.getWarnTime(),
          errTime: session.getErrTime(),
          formData: {
            ...(params.formData || {}),
            ...(params.formFiles || {}),
          },
        }
      )
    } else {
      requestResult = await request(
        {
          baseURL: params.baseUrl,
          headers: session.getHeaders(),
          method: params.method,
          url,
          params: params.query,
          data: params.body,
        },
        {
          warnTime: session.getWarnTime(),
          errTime: session.getErrTime(),
        }
      )
    }

    if (requestResult.error || !requestResult.response) {
      throw new ExternalServiceException(
        Consulta.name,
        requestResult.error,
        requestResult.errorMessage || ''
      )
    }

    return requestResult.response.data
  }
}
