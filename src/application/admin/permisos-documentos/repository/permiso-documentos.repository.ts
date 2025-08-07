import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { PermisoDocumentos } from '../entity'
import { BaseRepository } from '../../../../common/base'
import { CrearActualizarPermisoDocumentosDto } from '../dto/crear-permiso-documentos.dto'
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity'
import {
  PermisoDocumentosEstado,
  TipoOrigenPermisosDocumentosEnum,
  TipoDestinoPermisosDocumentosEnum,
} from '../constant'

@Injectable()
export class PermisoDocumentosRepository extends BaseRepository<PermisoDocumentos> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, PermisoDocumentos)
  }

  async crearPermisos(
    datos: CrearActualizarPermisoDocumentosDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<PermisoDocumentos> =
      new PermisoDocumentos({
        idOrigen: datos.origenId,
        tipoOrigen: datos.origenTipo,
        idDestino: datos.destinoId,
        tipoDestino: datos.destinoTipo,
        tipoDocumentos: datos.tipoDocumentos.join(','),
        usuarioCreacion: usuarioAuditoria,
      })

    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async buscarPermiso(
    origenId: string,
    origenTipo: TipoOrigenPermisosDocumentosEnum,
    destinoId: string,
    destinoTipo: TipoDestinoPermisosDocumentosEnum,
    transaction?: EntityManager
  ) {
    return await this.dbBuscarRegistro(
      {
        where: {
          idOrigen: origenId,
          tipoOrigen: origenTipo,
          idDestino: destinoId,
          tipoDestino: destinoTipo,
        },
      },
      transaction
    )
  }

  async eliminarPermisos(
    permisosEliminar: string[],
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(PermisoDocumentos)
      : this.dataSource.getRepository(PermisoDocumentos)

    const query = repo
      .createQueryBuilder()
      .delete()
      .from(PermisoDocumentos)
      .where('id IN (:...permisosEliminar)', {
        permisosEliminar,
      })

    return await query.execute()
  }

  async listarPermisosPorOrigen(
    idOrigen: string,
    tipoOrigen: string,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(PermisoDocumentos)
      : this.dataSource.getRepository(PermisoDocumentos)

    const query = repo
      .createQueryBuilder('permisoDocumentos')
      .leftJoin('permisoDocumentos.detallesPermiso', 'detallePermiso')
      .select([
        'permisoDocumentos.id',
        'permisoDocumentos.idDestino',
        'permisoDocumentos.idOrigen',
        'permisoDocumentos.tipoDestino',
        'permisoDocumentos.tipoOrigen',
        'permisoDocumentos.tipoDocumentos',
        'detallePermiso',
      ])
      .where('permisoDocumentos.idOrigen = :idOrigen', { idOrigen })
      .andWhere('permisoDocumentos.tipoOrigen = :tipoOrigen', {
        tipoOrigen,
      })
      .andWhere('permisoDocumentos.estado = :estado', {
        estado: PermisoDocumentosEstado.ACTIVO,
      })

    return await query.getMany()
  }

  async listarIdsPermisosPorOrigenSinDocumentos(
    idOrigenUsuario: string,
    idOrigenUnidad: string,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(PermisoDocumentos)
      : this.dataSource.getRepository(PermisoDocumentos)

    const query = repo
      .createQueryBuilder('permisoDocumentos')
      .leftJoinAndSelect('permisoDocumentos.detallesPermiso', 'detallePermiso')
      .select([
        'permisoDocumentos.id',
        'permisoDocumentos.idDestino',
        'permisoDocumentos.idOrigen',
        'permisoDocumentos.tipoDestino',
        'permisoDocumentos.tipoOrigen',
        'permisoDocumentos.tipoDocumentos',
        'detallePermiso.id',
        'detallePermiso.idPlantilla',
      ])
      .where(
        `((permisoDocumentos.idOrigen = :idOrigenUsuario AND permisoDocumentos.tipoOrigen = :tipoOrigenUsuario) 
        OR (permisoDocumentos.idOrigen = :idOrigenUnidad AND permisoDocumentos.tipoOrigen = :tipoOrigenUnidad))`,
        {
          idOrigenUsuario,
          idOrigenUnidad,
          tipoOrigenUsuario:
            TipoOrigenPermisosDocumentosEnum.USUARIO.toString(),
          tipoOrigenUnidad: TipoOrigenPermisosDocumentosEnum.UNIDAD.toString(),
        }
      )
      .andWhere('detallePermiso.idDocumento IS NULL')
      .andWhere('permisoDocumentos.estado = :estado', {
        estado: PermisoDocumentosEstado.ACTIVO,
      })

    return await query.getMany()
  }

  async listarIdsPermisosPorOrigenSinPlantillas(
    idOrigenUsuario: string,
    idOrigenUnidad: string,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(PermisoDocumentos)
      : this.dataSource.getRepository(PermisoDocumentos)

    const query = repo
      .createQueryBuilder('permisoDocumentos')
      .leftJoinAndSelect(
        'permisoDocumentos.detallesPermiso',
        'detallePermiso',
        'detallePermiso.idDocumento IS NOT NULL'
      )
      .select([
        'permisoDocumentos.id',
        'permisoDocumentos.idDestino',
        'permisoDocumentos.idOrigen',
        'permisoDocumentos.tipoDestino',
        'permisoDocumentos.tipoOrigen',
        'permisoDocumentos.tipoDocumentos',
        'detallePermiso.id',
        'detallePermiso.idDocumento',
      ])
      .where(
        `((permisoDocumentos.idOrigen = :idOrigenUsuario AND permisoDocumentos.tipoOrigen = :tipoOrigenUsuario) 
        OR (permisoDocumentos.idOrigen = :idOrigenUnidad AND permisoDocumentos.tipoOrigen = :tipoOrigenUnidad))`,
        {
          idOrigenUsuario,
          idOrigenUnidad,
          tipoOrigenUsuario:
            TipoOrigenPermisosDocumentosEnum.USUARIO.toString(),
          tipoOrigenUnidad: TipoOrigenPermisosDocumentosEnum.UNIDAD.toString(),
        }
      )
      .andWhere('permisoDocumentos.estado = :estado', {
        estado: PermisoDocumentosEstado.ACTIVO,
      })

    return await query.getMany()
  }

  async buscarPermisoPorOrigenDestino(
    idOrigen?: string,
    tipoOrigen?: TipoOrigenPermisosDocumentosEnum,
    idDestino?: string,
    tipoDestino?: TipoDestinoPermisosDocumentosEnum,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(PermisoDocumentos)
      : this.dataSource.getRepository(PermisoDocumentos)

    const query = repo
      .createQueryBuilder('permisoDocumentos')
      .leftJoin('permisoDocumentos.detallesPermiso', 'detallesPermiso')
      .select([
        'permisoDocumentos.id',
        'permisoDocumentos.idDestino',
        'permisoDocumentos.tipoDestino',
        'detallesPermiso.idPlantilla',
        'detallesPermiso.idDocumento',
      ])
      .andWhere('permisoDocumentos.estado = :estado', {
        estado: PermisoDocumentosEstado.ACTIVO,
      })
      .addOrderBy('detallesPermiso.idPlantilla')
      .addOrderBy('detallesPermiso.idDocumento')

    if (idOrigen && tipoOrigen) {
      query
        .andWhere('permisoDocumentos.idOrigen = :idOrigen', { idOrigen })
        .andWhere('permisoDocumentos.tipoOrigen = :tipoOrigen', {
          tipoOrigen,
        })
    }
    if (idDestino && tipoDestino) {
      query
        .andWhere('permisoDocumentos.idDestino = :idDestino', {
          idDestino,
        })
        .andWhere('permisoDocumentos.tipoDestino = :tipoDestino', {
          tipoDestino,
        })
    }

    const resultados = await query.getMany()

    // Agrupar los idDocumentos por idPlantilla
    const permisosAgrupados = resultados.map((permiso) => {
      const detallesAgrupados = permiso.detallesPermiso.reduce(
        (acc, detalle) => {
          const { idPlantilla, idDocumento } = detalle
          if (!acc[idPlantilla || '']) {
            acc[idPlantilla || ''] = []
          }
          if (idDocumento) acc[idPlantilla || ''].push(idDocumento)
          return acc
        },
        {}
      )

      const detallesPermiso = Object.keys(detallesAgrupados).map(
        (idPlantilla) => ({
          idPlantilla,
          idDocumentos: detallesAgrupados[idPlantilla]
            ? detallesAgrupados[idPlantilla]
            : [],
        })
      )

      return {
        id: permiso.id,
        idDestino: permiso.idDestino,
        tipoDestino: permiso.tipoDestino,
        detallesPermiso,
      }
    })

    return permisosAgrupados
  }
}
