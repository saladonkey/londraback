import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { ParametroValidacion } from '../entity'
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity'
import { BaseRepository } from '../../../common/base'
import { ActualizarParametroValidacionDto } from '../dto'

@Injectable()
export class ParametroValidacionRepository extends BaseRepository<ParametroValidacion> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, ParametroValidacion)
  }

  async actualizar(
    idParametroValidacion: string,
    datos: ActualizarParametroValidacionDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<ParametroValidacion> =
      new ParametroValidacion({
        valor: datos.valor,
        estado: datos.estado,
        usuarioCreacion: usuarioAuditoria,
      })
    return await this.dbActualizarRegistro(
      { id: idParametroValidacion },
      datosGuardar,
      transaction
    )
  }
}
