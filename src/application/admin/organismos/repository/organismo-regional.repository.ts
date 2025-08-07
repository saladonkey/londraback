import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager, Equal, Not } from 'typeorm'
import { OrganismoRegional } from '../entity'
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity'
import { BaseRepository } from '../../../../common/base'
import { CrearOrganismoRegionalDto } from '../dto'
@Injectable()
export class OrganismoRegionalRepository extends BaseRepository<OrganismoRegional> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, OrganismoRegional)
  }

  async crear(
    datos: CrearOrganismoRegionalDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<OrganismoRegional> =
      new OrganismoRegional({
        idOrganismo: datos.idOrganismo,
        idRegional: datos.idRegional,
        usuarioCreacion: usuarioAuditoria,
      })
    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async actualizar(
    idOrganismo: string,
    idRegional: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosActualizar: QueryDeepPartialEntity<OrganismoRegional> =
      new OrganismoRegional({
        idOrganismo,
        idRegional,
        usuarioModificacion: usuarioAuditoria,
      })
    return await this.dbActualizarRegistro(
      { idOrganismo },
      datosActualizar,
      transaction
    )
  }

  async actualizarRegionalOrganismos(
    idRegional: string,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosActualizar: QueryDeepPartialEntity<OrganismoRegional> =
      new OrganismoRegional({
        idRegional,
        usuarioModificacion: usuarioAuditoria,
      })
    return await this.dbActualizarRegistro(
      {
        idRegional: Not(Equal(idRegional)),
      },
      datosActualizar,
      transaction
    )
  }
}
