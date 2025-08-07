import { Inject, Injectable, PreconditionFailedException } from '@nestjs/common'
import { BaseService } from '../../../common/base'
import {
  ArchivoAdjuntoItem,
  ConfigArchivoAdjunto,
  ValorArchivoAdjunto,
} from './types'
import path, { extname } from 'path'
import {
  STORAGE_NFS_PATH_ADJUNTOS,
  STORAGE_NFS_PATH_TEMPORAL,
} from '../../../common/constants'
import { FileService } from '../../../common/lib/file.service'
import { UploadExtension } from '../../storage/constant'
import { EntityManager } from 'typeorm'
import { EtiquetaComponente } from '../index'
import { DatoDocumentoRepository } from '../../correspondencia/documentos/repository'
import { configPorOrigen } from '../../../common/constants/config-global'
import { OrigenUploadFile } from '../../storage/dto/subir-archivos.dto'
import { getHash256 } from '../../../common/lib/hash-sum.module'

export type ProcesarArchivoType = {
  uuid: string
  tipo: UploadExtension
  nombreOriginal: string
}

@Injectable()
export class ArchivoAdjuntoService extends BaseService {
  constructor(
    @Inject(DatoDocumentoRepository)
    private datoDocumentoRepositorio: DatoDocumentoRepository
  ) {
    super()
  }

  async armarValorArchivoAdjunto(
    idDocumento: string | null,
    valorComponente: ValorArchivoAdjunto,
    origen: OrigenUploadFile,
    configComponente: ConfigArchivoAdjunto,
    compRequerido: boolean,
    idRol: string | undefined,
    transaction?: EntityManager
  ) {
    const config = configPorOrigen(idRol)[origen]
    // PARA EL FUNCIONARIO SE RESPETA LA CANTIDAD DE ARCHIVOS DE LA PLANTILLA
    const maximoCantidadArchivos =
      origen === OrigenUploadFile.FUNCIONARIO
        ? configComponente.cantidad > config.cantidadMaximaArchivos
          ? config.cantidadMaximaArchivos
          : configComponente.cantidad
        : config.cantidadMaximaArchivos

    if (valorComponente?.archivos?.length > maximoCantidadArchivos) {
      throw new PreconditionFailedException(
        `Solo se permite subir ${maximoCantidadArchivos} archivos adjuntos.`
      )
    }
    if (
      valorComponente?.archivos?.length === 0 &&
      configComponente.requerido &&
      compRequerido
    ) {
      throw new PreconditionFailedException('El archivo adjunto es requerido.')
    }

    const archivos = valorComponente?.archivos
    const valorArchivoAdjunto: ValorArchivoAdjunto = { archivos: [] }

    const archivosTemporalesParaMover: ProcesarArchivoType[] = []
    const archivosTemporalesParaEliminar: ProcesarArchivoType[] = []

    if (archivos.length === 0 && !idDocumento) {
      return {
        valorArchivoAdjunto,
        archivosNuevos: archivosTemporalesParaMover,
        archivosEliminar: archivosTemporalesParaEliminar,
      }
    }

    if (!idDocumento) {
      valorArchivoAdjunto.archivos = await this.obtenerTamanioArchivos(
        archivos,
        origen
      )
      archivosTemporalesParaMover.push(
        ...valorArchivoAdjunto.archivos.map((item) => ({
          uuid: item.nombreUUID,
          tipo: item.tipo,
          nombreOriginal: item.nombreOriginal,
        }))
      )
    } else {
      const archivosAdjuntosDocumentos =
        await this.obtenerArchivosAdjuntosDocumento(idDocumento, transaction)

      const archivosAntiguos = archivos.filter((item) => {
        if (
          archivosAdjuntosDocumentos?.find(
            (arch) => arch.nombreUUID === item.nombreUUID
          )
        ) {
          return item
        }
      })

      const valorArchivosNuevos = await this.obtenerTamanioArchivos(
        archivos.filter(
          (item) =>
            !archivosAntiguos.find((arc) => arc.nombreUUID === item.nombreUUID)
        ),
        origen
      )

      // verificamos que archivos se eliminaron
      const archivosAntiguosGuardar = archivosAdjuntosDocumentos?.filter(
        (item) => {
          if (archivos.find((arch) => arch.nombreUUID === item.nombreUUID)) {
            return item
          }
        }
      )

      valorArchivoAdjunto.archivos = [
        ...valorArchivosNuevos,
        ...archivosAntiguosGuardar,
      ]

      const { archivosNuevos, archivosEliminar } =
        this.obtenerArchivosAdjuntosParaEliminarMover(
          valorArchivoAdjunto.archivos.map((item) => ({
            uuid: item.nombreUUID,
            nombre: item.nombreOriginal,
            tipo: item.tipo,
          })),
          archivosAdjuntosDocumentos.map(
            (arch: { nombreUUID: string; nombreOriginal: string }) => ({
              uuid: arch.nombreUUID,
              nombre: arch.nombreOriginal,
              tipo: UploadExtension.PDF,
            })
          )
        )

      const archivosParaMover = new Set([...archivosNuevos])
      archivosTemporalesParaMover.push(...archivosParaMover)
      archivosTemporalesParaEliminar.push(...archivosEliminar)
    }

    if (
      valorArchivoAdjunto.archivos.length > 1 &&
      // SE OMITE PARA EL NIDO DEBIDO A QUE EL ARCHIVO FÍSICO TODAVÍA NO EXISTE
      origen !== OrigenUploadFile.NIDO_LONDRAS
    ) {
      this.logger.debug(
        'Verificando archivos adjuntos duplicados',
        JSON.stringify(valorArchivoAdjunto.archivos)
      )
      // VERIFICAMOS QUE NO EXISTAN DOCUMENTOS DUPLICADOS POR EL HASH DE CADA ARCHIVO
      const hashArchivos = new Map<string, string>()
      for (const archivo of valorArchivoAdjunto.archivos) {
        const rutaTemp = path.resolve(
          String(STORAGE_NFS_PATH_TEMPORAL),
          archivo.tipo,
          archivo.nombreUUID
        )
        const fileExist = await FileService.existFile(rutaTemp)

        let fileBuffer: Buffer | string = ''
        let rutaArchivo: string

        if (!fileExist) {
          const fileAdjuntos = path.resolve(
            String(STORAGE_NFS_PATH_ADJUNTOS),
            archivo.nombreUUID
          )
          const fileExistAdjuntos = await FileService.existFile(fileAdjuntos)

          if (!fileExistAdjuntos) {
            this.logger.error(
              `No se pudo encontrar el archivo adjunto: ${archivo.nombreOriginal}`
            )
            throw new PreconditionFailedException(
              'No se pudo encontrar el archivo adjunto, por favor vuelva a intentarlo'
            )
          }

          rutaArchivo = fileAdjuntos
        } else {
          rutaArchivo = rutaTemp
        }

        fileBuffer = await FileService.readFile(rutaArchivo)
        const hash = getHash256(fileBuffer)

        if (hashArchivos.has(hash)) {
          throw new PreconditionFailedException(
            `El archivo "${archivo.nombreOriginal}" está duplicado, contiene el mismo contenido que "${hashArchivos.get(hash)}". Debe eliminar uno.`
          )
        }

        hashArchivos.set(hash, archivo.nombreOriginal)
      }
    }

    return {
      valorArchivoAdjunto,
      archivosNuevos: archivosTemporalesParaMover,
      archivosEliminar: archivosTemporalesParaEliminar,
    }
  }

  private async obtenerTamanioArchivos(
    archivos: ArchivoAdjuntoItem[],
    origen: OrigenUploadFile
  ) {
    const valorArchivos: ArchivoAdjuntoItem[] = []
    for (const archivoItem of archivos) {
      if (origen === OrigenUploadFile.NIDO_LONDRAS) {
        valorArchivos.push({
          id: archivoItem.nombreUUID.split('.')[0] || archivoItem.nombreUUID,
          uploaded: true,
          nombreOriginal: archivoItem.nombreOriginal,
          nombreUUID: archivoItem.nombreUUID,
          tamanioBytes: 0,
          tipo: UploadExtension.PDF,
        })
        continue
      }
      const rutaExtension = extname(archivoItem.nombreUUID).split('.')
      let rutaStorage = path.resolve(
        String(STORAGE_NFS_PATH_TEMPORAL),
        `${rutaExtension[1]}/${archivoItem.nombreUUID}`
      )

      let existeDocumento = await FileService.existFile(rutaStorage) // ruta archivo/temporal/pdf/file.pdf

      if (!existeDocumento) {
        rutaStorage = path.resolve(
          String(STORAGE_NFS_PATH_ADJUNTOS),
          archivoItem.nombreUUID
        )
        existeDocumento = await FileService.existFile(rutaStorage) // ruta archivo/adjuntos/file.pdf

        if (!existeDocumento) {
          throw new PreconditionFailedException(
            `El archivo ${archivoItem.nombreOriginal} no pudo ser encontrado. Por favor, vuelva a subirlo`
          )
        }
      }
      const fileStat = await FileService.stat(rutaStorage)
      const datosArchivo: ArchivoAdjuntoItem = {
        id: archivoItem.nombreUUID.split('.')[0] || archivoItem.nombreUUID,
        uploaded: true,
        nombreOriginal: archivoItem.nombreOriginal,
        nombreUUID: archivoItem.nombreUUID,
        tamanioBytes: fileStat.size,
        tipo: UploadExtension.PDF,
      }
      valorArchivos.push(datosArchivo)
    }
    return valorArchivos
  }

  private async obtenerArchivosAdjuntosDocumento(
    idDocumento: string,
    transaction?: EntityManager
  ) {
    const datosDocumentos =
      await this.datoDocumentoRepositorio.buscarDatosPorIdDocumento(
        idDocumento,
        transaction
      )

    const valorArchivosAdjuntosDocumento = datosDocumentos.filter(
      (item, index) =>
        item.clave === `${EtiquetaComponente.archivoAdjunto}_${index}`
    )

    if (valorArchivosAdjuntosDocumento.length > 1) {
      // EL COMPONENTE DE ARCHIVO ADJUNTO DEBE SER ÚNICO
      throw new PreconditionFailedException(
        'Hubo un error debido a que el componente archivo adjunto se encuentra duplicado.'
      )
    }

    const archivosAdjuntosExistentes: ArchivoAdjuntoItem[] = []
    if (valorArchivosAdjuntosDocumento[0]?.valor) {
      const valores: ValorArchivoAdjunto = valorArchivosAdjuntosDocumento[0]
        .valor.valor as ValorArchivoAdjunto
      if (valores) {
        archivosAdjuntosExistentes.push(...valores.archivos)
      }
    }

    return archivosAdjuntosExistentes
  }

  private obtenerArchivosAdjuntosParaEliminarMover(
    archivoList: Array<{
      uuid: string
      nombre: string
      tipo: UploadExtension
    }>,
    archivosAntiguos: Array<{
      uuid: string
      nombre: string
      tipo: UploadExtension
    }>
  ) {
    const uuidsNuevos = new Set(archivoList.map((arch) => arch.uuid))
    const uuidsAntiguos = new Set(archivosAntiguos.map((arch) => arch.uuid))

    const archivosEliminar: ProcesarArchivoType[] = archivosAntiguos
      .filter((item) => !uuidsNuevos.has(item.uuid))
      .map((item) => ({
        uuid: item.uuid,
        tipo: item.tipo,
        nombreOriginal: item.nombre,
      }))

    const archivosNuevos: ProcesarArchivoType[] = archivoList
      .filter((item) => !uuidsAntiguos.has(item.uuid))
      .map((item) => ({
        uuid: item.uuid,
        tipo: item.tipo,
        nombreOriginal: item.nombre,
      }))

    return {
      archivosNuevos,
      archivosEliminar,
    }
  }

  async procesarArchivosAdjuntos(
    archivosNuevos: Array<ProcesarArchivoType>,
    archivosEliminar: Array<ProcesarArchivoType>,
    lanzarError: boolean = true
  ) {
    for (const arch of archivosNuevos) {
      await this.moverArchivoAdjunto(arch, lanzarError)
    }

    if (archivosEliminar.length > 0) {
      for (const archivoItem of archivosEliminar) {
        await this.eliminarArchivoAdjunto(archivoItem)
      }
    }
  }

  private async moverArchivoAdjunto(
    archivo: ProcesarArchivoType,
    lanzarError: boolean
  ) {
    const existeArchAdjunto = await FileService.existFile(
      path.resolve(
        String(STORAGE_NFS_PATH_TEMPORAL),
        archivo.tipo,
        archivo.uuid
      )
    )

    if (!existeArchAdjunto) {
      if (lanzarError) {
        throw new PreconditionFailedException(
          `El archivo adjunto ${archivo.nombreOriginal || ''} no pudo ser encontrado. Por favor, vuelva a subirlo`
        )
      }
      this.logger.error(
        `No se pudo encontrar el archivo adjunto: ${archivo.uuid}`
      )
      return
    }

    const rutaOrigen = path.resolve(
      String(STORAGE_NFS_PATH_TEMPORAL),
      archivo.tipo,
      archivo.uuid
    )

    const rutaDestino = path.resolve(
      String(STORAGE_NFS_PATH_ADJUNTOS),
      archivo.uuid
    )

    try {
      await FileService.rename(rutaOrigen, rutaDestino)
    } catch (err) {
      throw new PreconditionFailedException(
        'Ocurrió un error al guardar el archivo adjunto',
        { cause: err.toString() }
      )
    }
  }

  private async eliminarArchivoAdjunto(archivoItem: ProcesarArchivoType) {
    const existeArchAdjunto = await FileService.existFile(
      path.resolve(String(STORAGE_NFS_PATH_ADJUNTOS), archivoItem.uuid)
    )
    if (!existeArchAdjunto) {
      this.logger.error(
        `No se pudo encontrar el archivo adjunto para eliminar: ${archivoItem.uuid}`
      )
      return
    }

    const rutaStorage = path.resolve(
      String(STORAGE_NFS_PATH_ADJUNTOS),
      `${archivoItem.uuid}`
    )
    await FileService.removeFile(rutaStorage).catch((err) =>
      this.logger.error(err)
    )
  }
}
