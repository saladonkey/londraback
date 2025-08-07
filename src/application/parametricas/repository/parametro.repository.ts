import { DataSource } from 'typeorm'
import { Injectable } from '@nestjs/common'
import { ActualizarParametroDto, CrearParametroDto } from '../dto'
import { Parametro } from '../entity'

@Injectable()
export class ParametroRepository {
  constructor(private dataSource: DataSource) {}

  async actualizar(
    id: string,
    parametroDto: ActualizarParametroDto,
    usuarioAuditoria: string
  ) {
    return await this.dataSource.getRepository(Parametro).update(
      id,
      new Parametro({
        ...parametroDto,
        usuarioModificacion: usuarioAuditoria,
      })
    )
  }

  async crear(parametroDto: CrearParametroDto, usuarioAuditoria: string) {
    return await this.dataSource
      .getRepository(Parametro)
      .save(
        new Parametro({ ...parametroDto, usuarioCreacion: usuarioAuditoria })
      )
  }
}
