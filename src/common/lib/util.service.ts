import { Injectable, PreconditionFailedException } from '@nestjs/common'
import dayjs from 'dayjs'
import { ParamTipoParticipanteHR } from '../constants/parametro.enum'
import { TipoPermisosDerivacionEnum } from '../../application/admin/permisos-derivacion/constant'
import path from 'path'
import { inspect } from 'util'
import { Messages } from '../constants/response-messages'
import equal from 'fast-deep-equal'
import { plainToInstance } from 'class-transformer'
import { validateSync } from 'class-validator'
import dotenv from 'dotenv'
import { FileService } from './file.service'
import { armarErroresValidacion } from '../pipes/custom-validation.pipe'
dotenv.config()

export type PersonaType = {
  nombres?: string | null
  primerApellido?: string | null
  segundoApellido?: string | null
}

const ENTORNO_DE_PRUEBAS_HABILITADO =
  process.env.DEMO_HABILITADO === 'true' &&
  process.env.NODE_ENV !== 'production'

@Injectable()
export class UtilService {
  /**
   * Devuelve una expresión SQL para validar el campo estado de un modelo
   * @param items {object} Conjunto de valores.
   * @returns {string} expresión SQL
   * @example
   * enum PersonaEstadoEnum {
   *   ACTIVO = 'ACTIVO',
   *   INACTIVO = 'INACTIVO',
   * }
   * const expression = UtilService.buildCheck(PersonaEstadoEnum)
   * // expression = "_estado IN ('ACTIVO', 'INACTIVO')"
   */
  static buildStatusCheck(items: object = {}): string {
    return UtilService.buildCheck('_estado', items)
  }

  /**
   * Devuelve una expresión SQL para validar tipos enumerados (Se utiliza con el decorador `@Check()`)
   * @param field {string} Nombre del campo de la tabla (tal y como se encuentra definido en la base de datos)
   * @param items {object} Conjunto de valores.
   * @returns {string} expresión SQL
   * @example
   * enum PersonaTipoDocumentoEnum {
   *   CI = 'CI',
   *   PASAPORTE = 'PASAPORTE',
   * }
   * const expression = UtilService.buildCheck('tipo_documento', PersonaTipoDocumentoEnum)
   * // expression = "tipo_documento IN ('CI', 'PASAPORTE')"
   * @example
   * const PersonaTipoDocumento = {
   *   CI: 'CI',
   *   PASAPORTE: 'PASAPORTE',
   * }
   * const expression = UtilService.buildCheck('tipo_documento', PersonaTipoDocumento)
   * // expression = "tipo_documento IN ('CI', 'PASAPORTE')"
   */
  static buildCheck(field: string, items: object = {}): string {
    const values = Object.keys(items).map((k) => items[k])
    if (values.length === 0) {
      throw new Error('[buildCheck] Debe especificarse al menos un item')
    }
    return `${field} IN ('${values.join(`','`)}')`
  }

  /**
   * Indica si la prueba de integración se encuentra activada (DEMO habilitado)
   * @returns
   */
  static modoPruebaActivado(): boolean {
    return ENTORNO_DE_PRUEBAS_HABILITADO
  }

  /**
   * @returns true si se debe usar el reporteador
   * @description Se utiliza para determinar si se debe usar el reporteador o no (GENERAR PDF'S)
   */
  static reporteadorHabilitado(): boolean {
    return process.env.REPORTEADOR_ENABLED === 'true'
  }

  static capitalizarPrimerasLetras(input: string) {
    return input
      .toLowerCase()
      .replace(/(^|\s)\S/g, (match) => match.toUpperCase())
  }

  static armarNombreCargoAsignado(datos: {
    tituloCargo: string
    esInterino?: boolean | null
  }): string {
    const interinoTXT = datos.esInterino ? ' (AI)' : ''
    const nombreCargo = `${datos.tituloCargo || ''}${interinoTXT}`
    return nombreCargo
  }

  static armarNombreCompleto(persona: PersonaType): string {
    const nombres = persona.nombres || ''
    const primerApellido = (persona.primerApellido ?? '') || ''
    const segundoApellido = (persona.segundoApellido ?? '') || ''
    return `${`${nombres} ${primerApellido}`.trim()} ${segundoApellido}`.trim()
  }

  static armarNombreCompletoPorApellido(persona: PersonaType): string {
    const nombres = persona.nombres || ''
    const primerApellido = (persona.primerApellido ?? '') || ''
    const segundoApellido = (persona.segundoApellido ?? '') || ''
    return `${`${primerApellido} ${segundoApellido}`.trim()} ${nombres}`.trim()
  }

  static armarInicialesNombre(persona: PersonaType): string {
    persona.nombres = this.obtenerIniciales(persona.nombres)
    return this.armarNombreCompleto(persona)
  }

  private static obtenerIniciales(nombre?: string | null): string {
    if (!nombre) return ''
    const nombres = nombre.split(' ')
    return nombres
      .map((item) => `${item.substring(0, 1).toUpperCase()}.`)
      .join(' ')
  }

  static formatoFecha(fecha: string | Date, formato = 'YYYY-MM-DD HH:mm:ss') {
    return dayjs(fecha).format(formato)
  }

  // Permitimos que el nombre de un archivo tenga caracteres especiales
  static normalizarNombreArchivo(nombre: string): string {
    return Buffer.from(`${nombre}`, 'latin1').toString('utf-8')
  }

  static generarMoscaPersona(persona: PersonaType): string {
    const primerNombre = persona.nombres?.split(' ')[0]?.charAt(0) || ''
    const segundoNombre = persona.nombres?.split(' ')[1]?.charAt(0) || ''
    const primerApellido = persona.primerApellido?.charAt(0) || ''
    const segundoApellido = persona.segundoApellido?.charAt(0) || ''
    return `${primerNombre}${segundoNombre}${primerApellido}${segundoApellido}`
      .toUpperCase()
      .trim()
  }

  static objectToLog(objeto: any, parentKey = ''): string {
    if (!objeto) return ''
    if (!this.esObjeto(objeto))
      return !parentKey
        ? objeto.toString()
        : `${parentKey}: ${!this.esObjeto(objeto, true) ? objeto.toString() : '{}'}`
    let str = ''
    for (const key in objeto) {
      if (
        Object.prototype.hasOwnProperty.call(objeto, key) &&
        !this.esNulo(objeto[key])
      ) {
        if (typeof objeto[key] === 'object') {
          const auxKey = parentKey ? `${parentKey}.${key}` : `${key}`
          str += `${UtilService.objectToLog(objeto[key], auxKey)} | `
        } else {
          str += `${parentKey}${parentKey ? '.' : ''}${key}: ${objeto[key]} | `
        }
      }
    }
    return str.trim().slice(0, -1).trim()
  }

  static esObjeto(obj?: any, objetoVacio = false): boolean {
    const evaluation =
      !!obj && typeof obj === 'object' && !(obj instanceof Date)
    return (
      evaluation &&
      (!objetoVacio
        ? Object.keys(obj).length > 0
        : Object.keys(obj).length === 0)
    )
  }

  private static esNulo(item: any): boolean {
    return !item && item !== 0 && typeof item !== 'boolean'
  }

  static obtenerUrl(url?: string, withSlash = true): string {
    if (!url || url.length === 0) return withSlash ? '/' : ''
    const hasSlash = url[url.length - 1] === '/'
    if ((withSlash && hasSlash) || (!withSlash && !hasSlash)) return url
    if (withSlash && !hasSlash) {
      return `${url}/`
    }
    if (!withSlash && hasSlash) {
      const urlArr = Array.from(url)
      urlArr.pop()
      return urlArr.join('')
    }
    return `${url}`
  }

  static obtenerErrorServicio(objErr?: any) {
    const error = 'error desconocido'
    if (!objErr) return error
    const busqueda = this.buscarEnObjeto(objErr)
    if (!busqueda && objErr instanceof Error) return objErr.message || error
    return busqueda || error
  }

  private static buscarEnObjeto(objErr: any) {
    if (typeof objErr === 'string') return objErr
    if (!this.esObjeto(objErr)) return undefined
    const keysError = ['error', 'message', 'statusText', 'mensaje']
    const key = this.buscarKey(objErr, keysError)
    if (key) return objErr[key]
    for (const key in objErr) {
      if (this.esObjeto(objErr[key])) {
        const busqueda = this.buscarEnObjeto(objErr[key])
        if (busqueda) return busqueda
      }
    }
    return undefined
  }

  private static buscarKey(obj: any, keys: string[]) {
    return Object.keys(obj).find(
      (key) => keys.includes(key) && !this.esObjeto(obj[key])
    )
  }

  /** Calculamos la cantidad de días que hay entre dos fechas **/
  static calcularTiempoAtencion(fechaAtencion: Date) {
    let tiempo: string
    let color: 'error' | 'warning' | 'success' = 'success'
    const inicioMs = dayjs().toDate().getTime()
    const finMs = fechaAtencion.getTime()
    const diferencia = finMs - inicioMs
    const dias = Math.floor(diferencia / (1000 * 60 * 60 * 24))

    if (dias > 0) {
      tiempo = `Tienes ${dias} día(s) para atender la hoja de ruta.`
      color = dias > 1 ? 'success' : 'warning'
    } else if (dias === 0) {
      tiempo = 'Hoy es el último día para atender la hoja de ruta.'
      color = 'warning'
    } else {
      tiempo = `Tu hoja de ruta esta retrasada por ${Math.abs(dias)} día(s).`
      color = 'error'
    }

    return { tiempo, color }
  }

  static obtenerTiempoDeAtencion(
    fechaAtencion: Date | null
  ): { titulo: string; color: string } | null {
    if (!fechaAtencion) return null
    const ahora = dayjs()
    const fechaLimite = dayjs(fechaAtencion)

    const diferenciaEnMs = fechaLimite.diff(ahora, 'millisecond')
    const diferenciaEnDias = Math.floor(diferenciaEnMs / (1000 * 60 * 60 * 24))

    let titulo: string
    let color = 'inherit'

    if (diferenciaEnDias > 1) {
      titulo = `Tienes ${diferenciaEnDias} días para atender la hoja de ruta.`
    } else if (diferenciaEnDias === 1) {
      titulo = 'Tienes 1 día para atender la hoja de ruta.'
    } else if (diferenciaEnDias === 0) {
      titulo = 'Hoy es el último día para atender la hoja de ruta.'
      color = 'primary'
    } else {
      const diasRetrasados = Math.abs(diferenciaEnDias)
      const textoDias = diasRetrasados === 1 ? 'día' : 'días'
      titulo = `Tu hoja de ruta está retrasada por ${diasRetrasados} ${textoDias}.`
      color = 'error'
    }
    return { titulo, color }
  }

  /**
   * Devuelve el valor del TipoPermisosDerivacionEnum si el tipo es ParamTipoParticipanteHR
   * @param tipoParticipante ParamTipoParticipanteHR
   * **/
  static obtenerTipoParticipante(tipoParticipante: ParamTipoParticipanteHR) {
    let tipoPermisoDerivacion: TipoPermisosDerivacionEnum
    switch (tipoParticipante) {
      case ParamTipoParticipanteHR.UNIDAD:
        tipoPermisoDerivacion = TipoPermisosDerivacionEnum.UNIDAD
        break
      case ParamTipoParticipanteHR.CARGO:
        tipoPermisoDerivacion = TipoPermisosDerivacionEnum.CARGO
        break
      case ParamTipoParticipanteHR.VENTANILLA:
        tipoPermisoDerivacion = TipoPermisosDerivacionEnum.VENTANILLA
        break
      case ParamTipoParticipanteHR.GESTOR_CORRESPONDENCIA:
        tipoPermisoDerivacion =
          TipoPermisosDerivacionEnum.GESTOR_CORRESPONDENCIA
        break
      case ParamTipoParticipanteHR.USUARIO:
        tipoPermisoDerivacion = TipoPermisosDerivacionEnum.VENTANILLA_DIGITAL
        break
      case ParamTipoParticipanteHR.ENTIDAD:
        tipoPermisoDerivacion = TipoPermisosDerivacionEnum.VENTANILLA_DIGITAL
        break
      default:
        throw new PreconditionFailedException(
          'Tipo de participante no reconocido'
        )
    }
    return tipoPermisoDerivacion
  }

  static armarURLSegura(urlBase: string, pathname: string, ...otros: string[]) {
    const rutaVerificada = path
      .resolve('/_root_/' + pathname, ...otros)
      .replace('/_root_/', urlBase)
    return rutaVerificada
  }

  static obtenerTamanioArchivo = async (
    path: string,
    unidad?: 'KB' | 'MB' | 'auto'
  ) => {
    try {
      const stats = await FileService.stat(path)
      const tamanioEnBytes = stats.size

      if (!unidad) return tamanioEnBytes

      let tamanioFormateado = 0

      switch (unidad) {
        case 'KB': {
          const tamanioEnKilobytes = tamanioEnBytes / 1024
          tamanioFormateado = Number(tamanioEnKilobytes.toFixed(2))
          break
        }
        case 'MB': {
          const tamanioEnMegabytes = tamanioEnBytes / (1024 * 1024)
          tamanioFormateado = Number(tamanioEnMegabytes.toFixed(2))
          break
        }
        case 'auto': {
          if (tamanioEnBytes < 1024 * 1024) {
            const tamanioEnKilobytes = tamanioEnBytes / 1024
            tamanioFormateado = Number(tamanioEnKilobytes.toFixed(2))
          } else {
            const tamanioEnMegabytes = tamanioEnBytes / (1024 * 1024)
            tamanioFormateado = Number(tamanioEnMegabytes.toFixed(2))
          }
          break
        }
        default:
          tamanioFormateado = tamanioEnBytes
      }
      return tamanioFormateado
    } catch (e) {
      return 0
    }
  }

  static reemplazarValores = (
    cadenaTexto: Messages,
    metadata: { [key: string]: unknown }
  ): Messages => {
    const resultado = cadenaTexto.replace(
      /\{(\w+)\}/g,
      (match: string, key: string): string => {
        const value =
          typeof metadata[key] === 'string'
            ? metadata[key]
            : typeof metadata[key] === 'undefined'
              ? undefined
              : inspect(metadata[key], false, null, false)
        const cValue = typeof value === 'undefined' ? '' : `${value}`
        return key in metadata ? cValue : match
      }
    )
    return resultado as Messages
  }

  static obtenerArchivosAdjuntosDeLosComponentes(data) {
    const valores = data?.valores
    const adjunto = Array.isArray(valores)
      ? valores.find((item) => item.etiqueta === 'archivoAdjunto')
      : null
    return adjunto?.valor?.valor?.archivos ?? []
  }

  static convertBytesToMB(bytes: number, cantidadDecimales: number = 2) {
    return Number((bytes / 1024 / 1024).toFixed(cantidadDecimales))
  }
  static convertMBtoBytes(mb: number): number {
    return Number(mb) * 1024 * 1024
  }

  /**
   * Obtenemos todas las etiquetas img de un contenido HTML
   * @param contenidoHTML Contenido HTML del que se desea obtener todas las etiquetas de imagen
   * @returns Retorna un arreglo con todas las rutas de las imágenes encontradas en el contenido HTML
   */
  static obtenerImagenesContenidoHTML(contenidoHTML: string) {
    const imageRegex = /<img\s+[^>]*src\s*=\s*["']([^"']+)["']/gi

    const imagesInContent: string[] = []
    let match: RegExpExecArray | null
    while ((match = imageRegex.exec(contenidoHTML)) !== null) {
      imagesInContent.push(match[1] || match[2])
    }
    return imagesInContent
  }

  /**
   * Obtener las imágenes nuevas, que se debe eliminar en el contenido HTML, obtener las imágenes
   * que se tiene el contenido html para verificar si imágenes u otros elementos son usados en
   * otros componentes y asi evitar eliminar
   * @param data Contenido HTML actual que tiene
   * @param newData Contenido HTML nuevo que se va a guardar
   * @returns {nuevasImagenes: string[], imagenesEliminar: string[],         imagesInContent: string[], newDataModificado: string}
   */
  static obtenerImagenesEliminadasHTML(data: string, newData: string) {
    const imagesInContent: string[] = this.obtenerImagenesContenidoHTML(data)
    const imagesInNewContent: string[] =
      this.obtenerImagenesContenidoHTML(newData)

    // Identificar imágenes nuevas y eliminadas
    const imagesNew = imagesInNewContent.filter(
      (src) =>
        !imagesInContent.includes(src) &&
        (!src.includes('data:image') || !src.includes('base64')) &&
        src.startsWith(String(process.env.URL_BACKEND))
    )
    const imagesDeleted = imagesInContent.filter(
      (src) =>
        !imagesInNewContent.includes(src) &&
        (!src.includes('data:image') || !src.includes('base64')) &&
        src.startsWith(String(process.env.URL_BACKEND))
    )

    // IDENTIFICAMOS LAS IMAGENES QUE ESTAN EN EL CONTENIDO QUE NO ESTEN EN NUEVAS O ELIMINADAS
    const imagesInContentFiltered = imagesInContent.filter(
      (src) =>
        !imagesDeleted.includes(src) &&
        (!src.includes('data:image') || !src.includes('base64')) &&
        src.startsWith(String(process.env.URL_BACKEND))
    )

    // Obtener solo el nombre del archivo de las URLs
    const getFileName = (url: string) => url.split('/').pop() || ''

    // SI NO HAY IMAGENES NUEVAS O ELIMINADAS, RETORNAMOS EL HTML SIN MODIFICAR
    if (
      (imagesNew.length === 0 && imagesDeleted.length === 0) ||
      data === newData
    ) {
      return {
        nuevasImagenes: [],
        imagenesEliminar: [],
        imagesInContent: imagesInContentFiltered
          .map(getFileName)
          .filter(Boolean),
        newDataModificado: newData,
      }
    }

    // OMITIMOS LAS IMÁGENES QUE NO TENGAN LA URL DEL BACKEND
    imagesDeleted.forEach((src) => {
      if (!src.includes(String(process.env.URL_BACKEND))) {
        imagesDeleted.splice(imagesDeleted.indexOf(src), 1)
      }
    })

    imagesNew.forEach((src) => {
      if (!src.includes(String(process.env.URL_BACKEND))) {
        imagesNew.splice(imagesNew.indexOf(src), 1)
      }
    })

    const modifyImagePath = (src: string) => {
      if (!src.split('/').pop()) return src

      const newUrl = FileService.getUrlCompleta(
        src.split('/').pop() || '',
        'imageHTML'
      )
      return newUrl
    }

    let htmlModificado: string = newData
    imagesNew.forEach((src) => {
      const newSrc = modifyImagePath(src)
      // Reemplazar la ruta antigua con la nueva en el HTML
      htmlModificado = htmlModificado.replace(`src="${src}"`, `src="${newSrc}"`)
    })

    return {
      nuevasImagenes: imagesNew.map(getFileName).filter(Boolean),
      imagenesEliminar: imagesDeleted.map(getFileName).filter(Boolean),
      imagesInContent: imagesInContentFiltered.map(getFileName).filter(Boolean),
      newDataModificado: htmlModificado,
    }
  }

  static verificaSiSonIguales({
    obj1,
    obj2,
    camposExcluir = [],
  }: {
    obj1: Record<string, any>
    obj2: Record<string, any>
    camposExcluir: string[]
  }): boolean {
    const limpiar = (obj: Record<string, unknown>) => {
      const copia = structuredClone(obj) // o JSON.parse(JSON.stringify(obj)) si no usas structuredClone
      camposExcluir.forEach((campo) => this.deepDelete(copia, campo))
      return copia
    }

    return equal(limpiar(obj1), limpiar(obj2))
  }

  private static deepDelete(obj: unknown, path: string) {
    const keys = path.replace(/\[(\d+)\]/g, '.$1').split('.')
    const lastKey = keys.pop()
    if (!lastKey) return // no hacer nada si no hay clave
    const target = keys.reduce((acc, key) => acc?.[key], obj)
    if (target && typeof target === 'object' && lastKey in target) {
      delete target[lastKey]
    }
  }

  static esValidoPorDTO<T extends object>(
    datos: unknown,
    claseDto: new () => T
  ) {
    const instancia = plainToInstance(claseDto, datos)
    const errores = validateSync(instancia, {
      whitelist: true,
      forbidNonWhitelisted: true,
    })

    if (errores.length > 0) {
      const error = armarErroresValidacion(errores)
      return {
        success: false,
        error: error.erroresTextoPlano,
      }
    }

    return {
      success: true,
    }
  }
}
