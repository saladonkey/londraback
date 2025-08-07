/* eslint-disable @typescript-eslint/no-unused-vars */
import { ConsultaConfig, ConsultaParams, WebOptions } from './types'
import { Consulta } from './Consulta'
import {
  DEFAULT_ELAPSED_TIME_ERROR_IN_SECONDS,
  DEFAULT_ELAPSED_TIME_WARNING_IN_SECONDS,
  Method,
} from './constants'

export class WebSession {
  private _demoActivado = false
  private readonly _options: WebOptions
  private _token: string | undefined
  private _user: string | undefined

  private readonly _warnTime: number
  private readonly _errTime: number

  constructor(options: WebOptions) {
    this._warnTime = Number(options.elapsedTimeInSeconds?.warning)
    this._errTime = Number(options.elapsedTimeInSeconds?.error)

    if (typeof options.elapsedTimeInSeconds?.warning === 'undefined') {
      this._warnTime = DEFAULT_ELAPSED_TIME_WARNING_IN_SECONDS
    }
    if (typeof options.elapsedTimeInSeconds?.error === 'undefined') {
      this._errTime = DEFAULT_ELAPSED_TIME_ERROR_IN_SECONDS
    }
    this._options = options
    this._token = options.apiToken
  }

  async autenticar(username: string, password: string): Promise<void> {
    const loginResult = await this.consultaLogin(username, password)
    this._token = loginResult.token
    this._user = loginResult.user
  }

  async cerrarSesion() {
    await this.consultaCerrarSesion()
    this._token = undefined
    this._user = undefined
  }

  protected consultaLogin(
    username: string,
    password: string
  ): Promise<{ user: string; token: string }> {
    throw new Error('El método aún no ha sido implementado')
  }

  protected consultaCerrarSesion(): Promise<void> {
    throw new Error('El método aún no ha sido implementado')
  }

  protected verificarDemoActivado(): Promise<void> {
    if (!this._demoActivado) {
      throw new Error('Debe habilitar el modo de pruebas para continuar')
    }
    return Promise.resolve()
  }

  setDemoActivado(demoActivado: boolean) {
    this._demoActivado = demoActivado
  }

  getDemoActivado() {
    return this._demoActivado
  }

  getHeaders(): { [key: string]: string } {
    const headers = {
      'content-type': 'application/json',
      'test-mode': '1',
    }
    if (this._token) {
      headers['Authorization'] = `Bearer ${this._token}`
    }
    return headers
  }

  getOptions() {
    return this._options
  }

  getToken() {
    return this._token
  }

  setToken(token: string, user: string) {
    this._token = token
    this._user = user
  }

  getUser() {
    return this._user
  }

  getWarnTime() {
    return this._warnTime
  }

  getErrTime() {
    return this._errTime
  }

  async consulta(
    targetFormat: string,
    serviceParams?: ConsultaParams<any, { [key: string]: string }, any> | null
  ) {
    await this.verificarDemoActivado()
    const [method, url] = targetFormat.split(' ') as [string, string]

    const serviceInstance = new Consulta<any, any, any, any>()
    serviceInstance.method = method.toLowerCase() as Method
    serviceInstance.url = url

    const opt: ConsultaConfig<any> = {
      baseUrl: this._options.apiUrl,
      method: serviceInstance.method,
      url: serviceInstance.url,
      body: serviceParams?.body || undefined,
      query: serviceParams?.query || undefined,
      params: serviceParams?.params || undefined,
      formData: serviceParams?.formData || undefined,
      formFiles: serviceParams?.formFiles || undefined,
    }

    const bodyResult = await serviceInstance.peticion(opt, this)
    return bodyResult.datos
  }

  async consultaSinExtraerDatos(
    targetFormat: string,
    serviceParams?: ConsultaParams<any, { [key: string]: string }, any> | null
  ) {
    await this.verificarDemoActivado()
    const [method, url] = targetFormat.split(' ') as [string, string]

    const serviceInstance = new Consulta<any, any, any, any>()
    serviceInstance.method = method.toLowerCase() as Method
    serviceInstance.url = url

    const opt: ConsultaConfig<any> = {
      baseUrl: this._options.apiUrl,
      method: serviceInstance.method,
      url: serviceInstance.url,
      body: serviceParams?.body || undefined,
      query: serviceParams?.query || undefined,
      params: serviceParams?.params || undefined,
      formData: serviceParams?.formData || undefined,
      formFiles: serviceParams?.formFiles || undefined,
    }

    const bodyResult = await serviceInstance.peticion(opt, this)
    return bodyResult
  }
}
