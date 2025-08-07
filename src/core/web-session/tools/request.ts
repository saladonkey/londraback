import { ExternalServiceException } from '../../../common/exceptions'
import { LoggerService } from '../../logger'
import axios, { AxiosRequestConfig } from 'axios'
import { RequestResult } from '../types'
import { TEST_MODE_ENABLED } from '../constants'

const logger = LoggerService.getInstance()

export const request = async (
  axiosConfig: AxiosRequestConfig,
  extraParams: {
    errTime: number
    warnTime: number
    formData?: { [key: string]: string | string[] }
  }
): Promise<RequestResult> => {
  const method = axiosConfig.method?.padEnd(6, ' ')
  let t2 = 0,
    elapsedTime: number,
    msg: string

  const requestInfo: RequestResult = {
    response: null,
    errorMessage: undefined,
    errorStack: undefined,
    error: null,
    config: axiosConfig,
  }

  const t1 = Date.now()
  try {
    axiosConfig.headers = axiosConfig.headers || {}
    axiosConfig.headers['test-mode'] = TEST_MODE_ENABLED
    const response = await axios(axiosConfig)
    t2 = Date.now()
    requestInfo.response = response
  } catch (error) {
    t2 = Date.now()
    const msg = 'Falló al consumir el servicio'
    const errorInfo = new ExternalServiceException('request', error, msg)
    requestInfo.response = error.response
    requestInfo.errorMessage = errorInfo.obtenerMensajeCliente()
    requestInfo.errorStack = errorInfo.stack
    requestInfo.error = error
    throw errorInfo
  } finally {
    elapsedTime = (t2 - t1) / 1000
    const statusCode = requestInfo.response?.status || '-'
    const statusText = requestInfo.response?.statusText || '-'
    msg = `${method} ${axiosConfig.url} ${statusCode} ${statusText} (${elapsedTime} seg)`

    const reqInfo: any = {
      axiosConfig,
    }
    const hasFormData = Object.keys(extraParams.formData || {}).length > 0
    if (hasFormData) {
      reqInfo.formData = extraParams?.formData
    }
    reqInfo.responseData = requestInfo.response?.data

    logger.trace(msg, {
      axiosConfig,
      responseBody: requestInfo.response?.data,
    })
  }

  return requestInfo
}
