import { AxiosResponse, AxiosRequestConfig } from 'axios'
import { Method } from '../constants'

export type ConsultaParams<B, Q, P> = {
  body?: B | null
  query?: Q | null
  params?: P | null
  formData?: { [key: string]: string } | null
  formFiles?: { [key: string]: string[] } | null
}

export type WebOptions = {
  apiUrl: string
  apiToken?: string // Para realizar consultas a nombre de un sistema
  elapsedTimeInSeconds?: {
    warning: number
    error: number
  }
}

export type RequestFilters = {
  [key: string]: string | number | boolean
}

export type RequestResult = {
  response: AxiosResponse | null
  config: AxiosRequestConfig
  error?: any
  errorMessage?: string
  errorStack?: string
}

export type ResultadoPeticion<R> = {
  finalizado: boolean
  mensaje: string
  datos: R
}

export type ConsultaConfig<B> = {
  baseUrl: string
  method: Method
  url: string
  body?: B
  query?: RequestFilters
  params?: RequestFilters
  formData?: { [key: string]: string }
  formFiles?: { [key: string]: string[] }
}
