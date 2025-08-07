import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { DetallePermisoDocumentos, PermisoDocumentos } from '../entity'
import { BaseRepository } from '../../../../common/base'
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity'
import { DetallePermisoDocumentosType } from '../dto/crear-permiso-documentos.dto'

@Injectable()
export class DetallePermisoDocumentosRepository extends BaseRepository<PermisoDocumentos> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, PermisoDocumentos)
  }

  async crearMultiplesDetallePermisos(
    detallesPermiso: DetallePermisoDocumentosType[],
    idPermisoDocumentos: string,
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const detallesPermisosData: QueryDeepPartialEntity<DetallePermisoDocumentos>[] =
      []

    detallesPermiso.forEach((detalle) => {
      if (detalle.idDocumentos.length === 0) {
        detallesPermisosData.push(
          new DetallePermisoDocumentos({
            idPlantilla: detalle.idPlantilla,
            idDocumento: undefined,
            idPermisoDocumento: idPermisoDocumentos,
            usuarioCreacion: usuarioAuditoria,
          })
        )
      } else {
        detalle.idDocumentos.forEach((idDocumento) => {
          detallesPermisosData.push(
            new DetallePermisoDocumentos({
              idPlantilla: detalle.idPlantilla,
              idDocumento: idDocumento,
              idPermisoDocumento: idPermisoDocumentos,
              usuarioCreacion: usuarioAuditoria,
            })
          )
        })
      }
    })

    await transaction
      .createQueryBuilder()
      .insert()
      .into(DetallePermisoDocumentos)
      .values(detallesPermisosData)
      .execute()
  }
  async eliminarDetallesPermisos(
    permisosEliminar: string[],
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(DetallePermisoDocumentos)
      : this.dataSource.getRepository(DetallePermisoDocumentos)

    const query = repo
      .createQueryBuilder()
      .delete()
      .from(DetallePermisoDocumentos)
      .where('idPermisoDocumento IN (:...permisosEliminar)', {
        permisosEliminar,
      })

    return await query.execute()
  }
}
