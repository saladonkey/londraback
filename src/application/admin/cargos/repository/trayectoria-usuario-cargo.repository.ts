import { Injectable } from '@nestjs/common'
import { BaseRepository } from '../../../../common/base'
import { TrayectoriaUsuarioCargo } from '../entity'
import { DataSource, EntityManager } from 'typeorm'
import { TrayectoriaUsuarioCargoEstado } from '../constant'
import { PaginacionQueryDto } from '../../../../common/dto/paginacion-query.dto'
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity'
import {
  GrupoParam,
  ParamTipoAsignacionCargo,
} from '../../../../common/constants/parametro.enum'

@Injectable()
export class TrayectoriaUsuarioCargoRepository extends BaseRepository<TrayectoriaUsuarioCargo> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, TrayectoriaUsuarioCargo)
  }

  async listarHistoricoUsuarioCargo(
    idUsuario: string,
    paginacionQueryDto: PaginacionQueryDto
  ) {
    const { limite, saltar, orden, sentido } = paginacionQueryDto
    const query = this.dataSource
      .getRepository(TrayectoriaUsuarioCargo)
      .createQueryBuilder('historicoUsuarioCargo')
      .leftJoinAndSelect('historicoUsuarioCargo.cargo', 'cargo')
      .leftJoinAndSelect('cargo.organismo', 'organismo')
      .leftJoinAndSelect(
        'historicoUsuarioCargo.paramTipoAsignacion',
        'paramTipoAsignacion',
        'paramTipoAsignacion.grupo = :grupoTAC',
        { grupoTAC: GrupoParam.TIPO_ASIGNACION_CARGO }
      )
      .select([
        'historicoUsuarioCargo.id',
        'historicoUsuarioCargo.idUsuario',
        'historicoUsuarioCargo.idCargo',
        'historicoUsuarioCargo.tipoAsignacion',
        'historicoUsuarioCargo.fechaInicio',
        'historicoUsuarioCargo.fechaFin',
        'historicoUsuarioCargo.fechaCreacion',
        'historicoUsuarioCargo.estado',
        'paramTipoAsignacion.id',
        'paramTipoAsignacion.codigo',
        'paramTipoAsignacion.nombre',
        'cargo.nombre',
        'cargo.id',
        'organismo.id',
        'organismo.nombre',
      ])
      .where('historicoUsuarioCargo.idUsuario = :idUsuario', {
        idUsuario: idUsuario,
      })
      .andWhere('historicoUsuarioCargo.estado = :estado', {
        estado: TrayectoriaUsuarioCargoEstado.ACTIVO,
      })
      .take(limite)
      .skip(saltar)

    switch (orden) {
      case 'cargo':
        query.addOrderBy('cargo.nombre', sentido)
        break
      case 'fecha_inicio':
        query.addOrderBy('historicoUsuarioCargo.fechaInicio', sentido)
        break
      case 'fecha_fin':
        query.addOrderBy('historicoUsuarioCargo.fechaFin', sentido)
        break
      case 'tipo':
        query.addOrderBy('historicoUsuarioCargo.tipoAsignacion', sentido)
        break
      default:
        query.addOrderBy('historicoUsuarioCargo.fechaCreacion', 'DESC')
    }

    return await query.getManyAndCount()
  }

  async crearHistorico(
    datos: {
      idUsuario: string
      idCargo: string
      tipoAsignacion: ParamTipoAsignacionCargo
      fechaInicio: Date
      fechaFin: Date
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<TrayectoriaUsuarioCargo> =
      new TrayectoriaUsuarioCargo({
        idUsuario: datos.idUsuario,
        idCargo: datos.idCargo,
        tipoAsignacion: datos.tipoAsignacion,
        fechaInicio: datos.fechaInicio,
        fechaFin: datos.fechaFin,
        estado: TrayectoriaUsuarioCargoEstado.ACTIVO,
        usuarioCreacion: usuarioAuditoria,
      })
    return await this.dbCrearRegistro(datosGuardar, transaction)
  }
}
