import { BaseService } from '../../../../common/base'
import { EntityManager } from 'typeorm'
import { EntidadService } from '../../../admin/entidades/service'
import { Inject, PreconditionFailedException } from '@nestjs/common'
import { TipoInstancia } from '../../../admin/entidades/constant'
import {
  CiteDocumentoRepository,
  CiteHojaRutaRepository,
  CorrelativoDocumentoRepository,
  CorrelativoHojaRutaRepository,
} from '../repository'
import { EstadoCiteDocumento, OrigenCite } from '../constant'
import dayjs from 'dayjs'
import { OrganismoService } from '../../../admin/organismos/service'
import { Organismo } from '../../../admin/organismos/entity'
import { RegionalService } from '../../../admin/regionales/service'
import { Messages } from '../../../../common/constants/response-messages'
import { customAlphabet } from 'nanoid'
import { numbers, uppercase } from 'nanoid-dictionary'
import {
  SEPARADOR_CITES,
  SIGLA_CITE_HOJA_RUTA,
  SIGLA_CITE_HOJA_RUTA_API,
  SIGLA_CITE_HOJA_RUTA_DIGITAL,
  SIGLA_CITE_HOJA_RUTA_FISICO,
} from '../../../../common/constants'

interface DatosCorrelativoHojaRuta {
  cite: string
  fechaCite: string
  siglaRaizEntidad: string
  gestionActual: number
  correlativo: number
}

interface DatosCorrelativoDocumento {
  id?: string
  cite: string
  fechaCite?: string
  siglaRaizEntidad?: string
  gestionActual: number
  correlativo: number
  codigo: string
  siglaPlantilla: string
  siglaRegional: string
  siglaOrganismo?: string
}

interface DatosHojaRuta {
  idRegional: string | undefined
  origen: OrigenCite
  copia: boolean
}

interface DatosCiteDocumento {
  idOrganismo?: string
  idRegional?: string
  siglaPlantilla: string
}

export class GestorCiteService extends BaseService {
  constructor(
    @Inject(CorrelativoHojaRutaRepository)
    private correlativoHojaRutaReposittorio: CorrelativoHojaRutaRepository,
    @Inject(CiteHojaRutaRepository)
    private citeHojaRutaRepositorio: CiteHojaRutaRepository,
    @Inject(CorrelativoDocumentoRepository)
    private correlativoDocumentoRepositorio: CorrelativoDocumentoRepository,
    @Inject(CiteDocumentoRepository)
    private citeDocumentoRepositorio: CiteDocumentoRepository,
    private entidadServicio: EntidadService,
    private organismoServicio: OrganismoService,
    private regionalServicio: RegionalService
  ) {
    super()
  }

  async generarCiteDocumento(
    idDocumento: string,
    datos: DatosCiteDocumento,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const op = async (transaction: EntityManager) => {
      const tieneCite = await this.citeDocumentoRepositorio.verificaSiTieneCite(
        idDocumento,
        transaction
      )

      if (tieneCite) {
        throw new PreconditionFailedException(
          `El documento (id=${idDocumento}) ya tiene asignado un CITE`
        )
      }

      const objLog = { ...datos, usuarioAuditoria }
      this.logInfo(objLog, 'generando cite documento')
      const datosCorrelativo = await this.obtenerNuevoCiteDocumento(
        datos,
        transaction,
        objLog
      )
      const idCite = await this.registrarCiteCorrelativoDocumento(
        datosCorrelativo,
        usuarioAuditoria,
        transaction,
        objLog
      )
      const { cite: nuevoCite, codigo, fechaCite } = datosCorrelativo

      return { nuevoCite, idCite, codigo, fecha: fechaCite }
    }

    return transaction
      ? await op(transaction)
      : await this.citeHojaRutaRepositorio.runTransaction(op)
  }

  async generarCiteHojaRuta(
    idHojaRuta: string,
    datos: DatosHojaRuta,
    usuarioAuditoria: string,
    transaction?: EntityManager,
    objLog?: any
  ) {
    const op = async (transaction: EntityManager) => {
      const tieneCite = await this.citeHojaRutaRepositorio.verificaSiTieneCite(
        idHojaRuta,
        transaction
      )
      if (tieneCite) {
        throw new PreconditionFailedException(
          `La hoja de ruta (id=${idHojaRuta}) ya tiene asignada un CITE`
        )
      }

      this.logInfo(objLog, 'Obteniendo nuevo cite')
      const datosCorrelativo = await this.obtenerNuevoCite(
        datos,
        transaction,
        objLog
      )

      this.logInfo(objLog, 'Registrando cite correlativo')
      const idCite = await this.registrarCiteCorrelativo(
        datosCorrelativo,
        datos,
        usuarioAuditoria,
        transaction
      )
      const { cite, fechaCite } = datosCorrelativo
      return { nuevoCite: cite, idCite, fecha: fechaCite }
    }

    return transaction
      ? await op(transaction)
      : await this.citeHojaRutaRepositorio.runTransaction(op)
  }

  async anularCite(
    idCite: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    return await this.citeDocumentoRepositorio.actualizarEstado(
      idCite,
      EstadoCiteDocumento.ANULADO,
      usuarioAuditoria,
      transaction
    )
  }

  private async generarSiglaRaizEntidadRegional(
    idRegional: string | undefined,
    transaction: EntityManager
  ) {
    const entidad =
      await this.entidadServicio.buscarEntidadConfigurada(transaction)

    if (!entidad) {
      throw new PreconditionFailedException('No se ha configurado la entidad')
    }

    if (entidad.tipoInstancia !== TipoInstancia.REGIONAL || !idRegional)
      return entidad.sigla
    const regional = await this.regionalServicio.buscarPorId(
      idRegional,
      transaction
    )
    if (!regional) {
      throw new PreconditionFailedException(Messages.REGIONAL_NOT_FOUND)
    }
    const base = `${entidad.sigla}${SEPARADOR_CITES}${regional.sigla}`
    return base
  }

  private async _generarSiglaOrganismos(
    idOrganismo: string,
    transaction: EntityManager
  ) {
    const organismo = await this.organismoServicio.buscarOrganismoPorId(
      idOrganismo,
      transaction
    )
    if (!organismo) {
      throw new PreconditionFailedException('No se ha configurado el organismo')
    }

    const padres = await this.organismoServicio._listarPadresTree(
      organismo,
      transaction
    )

    const concatenar = (organismo: Organismo) => {
      if (organismo.padre && !organismo.padre.padre) {
        return organismo.sigla
      }
      if (organismo.padre) {
        return (
          concatenar(organismo.padre) + `${SEPARADOR_CITES}` + organismo.sigla
        )
      }
    }
    return concatenar(padres)
  }

  private async obtenerNuevoCite(
    datos: DatosHojaRuta,
    transaction: EntityManager,
    objLog?: any
  ): Promise<DatosCorrelativoHojaRuta> {
    const { idRegional, origen } = datos
    this.logInfo(objLog, 'Obteniendo cite hoja ruta')
    const siglaRaizEntidad = await this.generarSiglaRaizEntidadRegional(
      idRegional,
      transaction
    )
    const fechaActual = dayjs()
    const gestionActual = +fechaActual.format('YYYY')
    const datosCorrelativo =
      await this.correlativoHojaRutaReposittorio.ultimoCorrelativo(
        siglaRaizEntidad,
        gestionActual,
        origen,
        transaction
      )
    const correlativo = Number(datosCorrelativo?.correlativo || 0) + 1
    const tipoOrigenCite = {
      [OrigenCite.EXTERNO_DIGITAL]: SIGLA_CITE_HOJA_RUTA_DIGITAL,
      [OrigenCite.EXTERNO_FISICO]: SIGLA_CITE_HOJA_RUTA_FISICO,
      [OrigenCite.EXTERNO_API]: SIGLA_CITE_HOJA_RUTA_API,
    }

    const cantidadCerosCite =
      Number(process.env.CANTIDAD_CEROS_CITE_HOJA_RUTA) || 0

    return {
      cite: `${
        tipoOrigenCite[origen] || SIGLA_CITE_HOJA_RUTA
      }${SEPARADOR_CITES}${siglaRaizEntidad}${SEPARADOR_CITES}${correlativo.toString().padStart(cantidadCerosCite, '0')}${SEPARADOR_CITES}${gestionActual}`,
      fechaCite: fechaActual.format('YYYY-MM-DD'),
      siglaRaizEntidad,
      gestionActual,
      correlativo,
    }
  }

  private async registrarCiteCorrelativo(
    datosCorrelativo: DatosCorrelativoHojaRuta,
    datos: DatosHojaRuta,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const { cite, siglaRaizEntidad, gestionActual, correlativo } =
      datosCorrelativo
    const { origen, copia } = datos
    if (correlativo === 1) {
      await this.correlativoHojaRutaReposittorio.guardarCorrelativo(
        {
          siglaRegional: siglaRaizEntidad,
          gestion: gestionActual,
          origen,
          correlativo,
        },
        usuarioAuditoria,
        transaction
      )
    } else {
      await this.correlativoHojaRutaReposittorio.actualizarCorrelativo(
        {
          siglaRegional: siglaRaizEntidad,
          gestion: gestionActual,
          origen,
        },
        correlativo,
        usuarioAuditoria,
        transaction
      )
    }
    return await this.citeHojaRutaRepositorio.guardarCite(
      { cite, copia },
      usuarioAuditoria,
      transaction
    )
  }

  private async obtenerNuevoCiteDocumento(
    datos: DatosCiteDocumento,
    transaction: EntityManager,
    objLog?: any
  ): Promise<DatosCorrelativoDocumento> {
    const { idOrganismo, idRegional, siglaPlantilla } = datos
    this.logInfo(objLog, 'Obteniendo cite documento')
    const siglaRegional = await this.generarSiglaRaizEntidadRegional(
      idRegional,
      transaction
    )
    let siglaOrganismo: undefined | string = undefined
    if (idOrganismo) {
      siglaOrganismo = await this._generarSiglaOrganismos(
        idOrganismo,
        transaction
      )
    }
    const fechaActual = dayjs()
    const gestionActual = +fechaActual.format('YYYY')
    const datosCorrelativo =
      await this.correlativoDocumentoRepositorio.ultimoCorrelativo(
        siglaPlantilla,
        gestionActual,
        siglaOrganismo,
        siglaRegional,
        transaction
      )
    const correlativo = Number(datosCorrelativo?.correlativo || 0) + 1

    const cantidadCerosCite =
      Number(process.env.CANTIDAD_CEROS_CITE_DOCUMENTO) || 0
    return {
      id: datosCorrelativo?.id,
      cite: `${siglaRegional}${SEPARADOR_CITES}${siglaOrganismo ? siglaOrganismo + `${SEPARADOR_CITES}` : ''}${siglaPlantilla}${SEPARADOR_CITES}${correlativo
        .toString()
        .padStart(cantidadCerosCite, '0')}${SEPARADOR_CITES}${gestionActual}`,
      codigo: this.generarCodigoDocumento(6),
      fechaCite: fechaActual.format('DD/MM/YYYY'),
      gestionActual,
      correlativo,
      siglaPlantilla,
      siglaRegional,
      siglaOrganismo,
    }
  }

  private async registrarCiteCorrelativoDocumento(
    datos: DatosCorrelativoDocumento,
    usuarioAuditoria: string,
    transaction: EntityManager,
    objLog?: any
  ) {
    this.logInfo(objLog, 'registrando correlativo documento')
    const {
      id,
      siglaPlantilla,
      gestionActual,
      siglaOrganismo,
      siglaRegional,
      correlativo,
      cite,
    } = datos
    if (!id) {
      await this.correlativoDocumentoRepositorio.guardarCorrelativo(
        {
          siglaPlantilla,
          gestion: gestionActual,
          siglaOrganismo,
          correlativo,
          siglaRegional,
        },
        usuarioAuditoria,
        transaction
      )
    } else {
      await this.correlativoDocumentoRepositorio.actualizarCorrelativoPorId(
        id,
        correlativo,
        usuarioAuditoria,
        transaction
      )
    }

    const idCiteDocumento = await this.citeDocumentoRepositorio.guardarCite(
      { cite },
      usuarioAuditoria,
      transaction
    )
    return idCiteDocumento.id
  }

  private generarCodigoDocumento(longitud: number) {
    const customNanoID = customAlphabet(uppercase + numbers, longitud)

    return customNanoID()
  }
}
