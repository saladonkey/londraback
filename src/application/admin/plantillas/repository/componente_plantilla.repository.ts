import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { BaseRepository } from '../../../../common/base'
import { ConfigComponenteJSON, EstadoComponentePlantilla } from '../constant'
import { ComponentePlantilla } from '../entity'
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity'

@Injectable()
export class ComponentePlantillaRepository extends BaseRepository<ComponentePlantilla> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, ComponentePlantilla)
  }

  async crear(
    datos: {
      idComponente: string
      idPlantilla: string
      posicion: number
      config: ConfigComponenteJSON
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<ComponentePlantilla> =
      new ComponentePlantilla({
        idComponente: datos.idComponente,
        idPlantilla: datos.idPlantilla,
        posicion: datos.posicion,
        config: datos.config,
        estado: EstadoComponentePlantilla.ACTIVO,
        usuarioCreacion: usuarioAuditoria,
      })
    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async activar(
    idComponentePlantilla: string,
    datos: {
      posicion: number
      config: ConfigComponenteJSON
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<ComponentePlantilla> =
      new ComponentePlantilla({
        posicion: datos.posicion,
        config: datos.config,
        estado: EstadoComponentePlantilla.ACTIVO,
        usuarioModificacion: usuarioAuditoria,
      })

    return await this.dbActualizarRegistro(
      { id: idComponentePlantilla },
      datosGuardar,
      transaction
    )
  }

  async inactivar(
    idComponentePlantilla: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<ComponentePlantilla> =
      new ComponentePlantilla({
        estado: EstadoComponentePlantilla.INACTIVO,
        usuarioModificacion: usuarioAuditoria,
      })

    return await this.dbActualizarRegistro(
      { id: idComponentePlantilla },
      datosGuardar,
      transaction
    )
  }
}
