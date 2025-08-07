import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { BaseRepository } from '../../../../common/base'
import { CorrelativoHojaRuta } from '../entity'
import { OrigenCite } from '../constant'
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity'

@Injectable()
export class CorrelativoHojaRutaRepository extends BaseRepository<CorrelativoHojaRuta> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, CorrelativoHojaRuta)
  }

  async ultimoCorrelativo(
    siglaRegional: string | undefined,
    gestion: number,
    origen: OrigenCite,
    transaction?: EntityManager
  ) {
    const result = await this.dbObtenerRepo(transaction).manager.query(
      `select ${process.env.DB_SCHEMA_HOJAS_RUTA}.obtener_correlativo($1, $2, $3) as correlativo`,
      [gestion, origen, siglaRegional]
    )
    return result.pop()
  }

  async guardarCorrelativo(
    datos: {
      siglaRegional: string | undefined
      gestion: number
      correlativo: number
      origen: OrigenCite
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<CorrelativoHojaRuta> =
      new CorrelativoHojaRuta({
        siglaRegional: datos.siglaRegional,
        gestion: datos.gestion,
        correlativo: datos.correlativo,
        origen: datos.origen,
        usuarioCreacion: usuarioAuditoria,
      })

    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async actualizarCorrelativo(
    filtroActualizarCorrelativo: {
      siglaRegional: string | undefined
      gestion: number
      origen: OrigenCite
    },
    nuevoCorrelativo: number,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const { siglaRegional, gestion, origen } = filtroActualizarCorrelativo

    const criterioActualziar = {
      gestion,
      origen,
      ...(siglaRegional ? { siglaRegional } : {}),
    }
    const datosActualizar = new CorrelativoHojaRuta({
      correlativo: nuevoCorrelativo,
      usuarioModificacion: usuarioAuditoria,
    })

    return await this.dbActualizarRegistro(
      criterioActualziar,
      datosActualizar,
      transaction
    )
  }
}
