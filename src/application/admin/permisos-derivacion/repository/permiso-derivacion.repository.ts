import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { PermisoDerivacion } from '../entity'
import { BaseRepository } from '../../../../common/base'
import { CrearActualizarPermisoDerivacionDto } from '../dto/crear-permiso-derivacion.dto'
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity'
import {
  PermisoDerivacionEstado,
  TipoPermisosDerivacionEnum,
} from '../constant'
import { Ventanilla } from '../../ventanillas/entity'
import { TipoVentanilla, VentanillaEstado } from '../../ventanillas/constant'
import { GestorCorrespondenciaEstado } from '../../gestores-correspondencia/constant'
import { GestorCorrespondencia } from '../../gestores-correspondencia/entity'
import { Cargo } from '../../cargos/entity'
import { CargoEstado, UsuarioCargoEstado } from '../../cargos/constant'
import { OrganismoEstado } from '../../organismos/constant'

@Injectable()
export class PermisoDerivacionRepository extends BaseRepository<PermisoDerivacion> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, PermisoDerivacion)
  }

  runTransaction<E>(op: (entityManager: EntityManager) => Promise<E>) {
    return this.dataSource.transaction<E>(op)
  }

  async crearPermisos(
    datos: CrearActualizarPermisoDerivacionDto,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: QueryDeepPartialEntity<PermisoDerivacion> =
      new PermisoDerivacion({
        idOrigen: datos.origenId,
        tipoOrigen: datos.origenTipo,
        idDestino: datos.destinoId,
        tipoDestino: datos.destinoTipo,
        usuarioCreacion: usuarioAuditoria,
      })

    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async crearMultiplesPermisos(
    permisos: CrearActualizarPermisoDerivacionDto[],
    usuarioAuditoria: string,
    transaction: EntityManager
  ) {
    const permisosData: QueryDeepPartialEntity<PermisoDerivacion>[] =
      permisos.map((permiso) => {
        return new PermisoDerivacion({
          idOrigen: permiso.origenId,
          tipoOrigen: permiso.origenTipo,
          idDestino: permiso.destinoId,
          tipoDestino: permiso.destinoTipo,
          usuarioCreacion: usuarioAuditoria,
        })
      })
    await transaction
      .createQueryBuilder()
      .insert()
      .into(PermisoDerivacion)
      .values(permisosData)
      .execute()
  }

  async buscarPermiso(
    origenId: string,
    origenTipo: TipoPermisosDerivacionEnum,
    destinoId: string,
    destinoTipo: TipoPermisosDerivacionEnum,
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
      ? transaction.getRepository(PermisoDerivacion)
      : this.dataSource.getRepository(PermisoDerivacion)

    const query = repo
      .createQueryBuilder()
      .delete()
      .from(PermisoDerivacion)
      .where('id IN (:...permisosEliminar)', {
        permisosEliminar,
      })

    return await query.execute()
  }

  async listarPermisosPorOrigen(
    idOrigen: string,
    tipoOrigen: TipoPermisosDerivacionEnum,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(PermisoDerivacion)
      : this.dataSource.getRepository(PermisoDerivacion)

    const query = repo
      .createQueryBuilder('permisoDerivacion')
      .select([
        'permisoDerivacion.id',
        'permisoDerivacion.idDestino',
        'permisoDerivacion.tipoDestino',
      ])
      .where('permisoDerivacion.idOrigen = :idOrigen', { idOrigen })
      .andWhere('permisoDerivacion.tipoOrigen = :tipoOrigen', {
        tipoOrigen,
      })
      .andWhere('permisoDerivacion.estado = :estado', {
        estado: PermisoDerivacionEstado.ACTIVO,
      })

    return await query.getMany()
  }

  async listarVentanillasConPermisos(
    idOrigen: string,
    tipoOrigen: TipoPermisosDerivacionEnum,
    incluirVentanillaDigital = false,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(Ventanilla)
      : this.dataSource.getRepository(Ventanilla)

    const query = repo
      .createQueryBuilder('ventanilla')
      .innerJoin('ventanilla.regional', 'regional')
      .leftJoin(
        PermisoDerivacion,
        'permisoDerivacion',
        'permisoDerivacion.idDestino = ventanilla.id  and permisoDerivacion.idOrigen = :idOrigen and permisoDerivacion.tipoOrigen = :tipoOrigen and permisoDerivacion.tipoDestino = :tipoDestino',
        {
          idOrigen,
          tipoOrigen,
          tipoDestino: TipoPermisosDerivacionEnum.VENTANILLA,
        }
      )
      .select([
        'ventanilla.id as "idVentanilla"',
        'ventanilla.nombre as "nombreVentanilla"',
        'ventanilla.direccion as "direccionVentanilla"',
        'ventanilla.tipo as "tipoVentanilla"',
        'ventanilla.idRegional as "idRegional"',
        'regional.nombre as "nombreRegional"',
        'regional.color as "colorRegional"',
        'regional.sigla as "siglaRegional"',
        'permisoDerivacion.id as "idPermisoDerivacion"',
        'permisoDerivacion.idDestino as "idDestino"',
      ])
      .where('ventanilla.estado = :estado', {
        estado: VentanillaEstado.ACTIVO,
      })

    if (!incluirVentanillaDigital) {
      query.andWhere('ventanilla.tipo != :tipo', {
        tipo: TipoVentanilla.DIGITAL,
      })
    }
    if (tipoOrigen === TipoPermisosDerivacionEnum.VENTANILLA) {
      query.andWhere('ventanilla.id != :idVentanillaOrigen', {
        idVentanillaOrigen: idOrigen,
      })
    }

    return await query.getRawMany()
  }

  async listarGestoresCorrespondenciaConPermisos(
    idOrigen: string,
    tipoOrigen: TipoPermisosDerivacionEnum,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(GestorCorrespondencia)
      : this.dataSource.getRepository(GestorCorrespondencia)

    const query = repo
      .createQueryBuilder('gestorCorrespondencia')
      .innerJoin('gestorCorrespondencia.regional', 'regional')
      .leftJoin(
        PermisoDerivacion,
        'permisoDerivacion',
        'permisoDerivacion.idDestino = gestorCorrespondencia.id  and permisoDerivacion.idOrigen = :idOrigen and permisoDerivacion.tipoOrigen = :tipoOrigen and permisoDerivacion.tipoDestino = :tipoDestino',
        {
          idOrigen,
          tipoOrigen,
          tipoDestino: TipoPermisosDerivacionEnum.GESTOR_CORRESPONDENCIA,
        }
      )
      .select([
        'gestorCorrespondencia.id as "idGestorCorrespondencia"',
        'gestorCorrespondencia.nombre as "nombreGestorCorrespondencia"',
        'gestorCorrespondencia.idRegional as "idRegional"',
        'regional.nombre as "nombreRegional"',
        'regional.color as "colorRegional"',
        'regional.sigla as "siglaRegional"',
        'permisoDerivacion.id as "idPermisoDerivacion"',
        'permisoDerivacion.idDestino as "idDestino"',
      ])
      .where('gestorCorrespondencia.estado = :estado', {
        estado: GestorCorrespondenciaEstado.ACTIVO,
      })

    if (tipoOrigen === TipoPermisosDerivacionEnum.GESTOR_CORRESPONDENCIA) {
      query.andWhere(
        'gestorCorrespondencia.id != :idGestorCorrespondenciaOrigen',
        {
          idGestorCorrespondenciaOrigen: idOrigen,
        }
      )
    }

    return await query.getRawMany()
  }

  async obtenerIdOrganismoPorIdCargo(
    idCargo: string[],
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(Cargo)
      : this.dataSource.getRepository(Cargo)

    const query = repo
      .createQueryBuilder('cargo')
      .innerJoin('cargo.organismo', 'organismo', 'organismo.estado = :estado', {
        estado: OrganismoEstado.ACTIVO,
      })
      .select(['cargo.id_organismo as "idOrganismo"'])
      .where('cargo.estado = :estado', {
        estado: CargoEstado.ACTIVO,
      })

    query.andWhere('cargo.id  IN (:...idCargo) ', {
      idCargo: idCargo,
    })
    return await query.getRawMany()
  }

  ///////////////////////////////////////////////////////////////////////////////////
  // START: Sección Permisos configurados - para ventanilla digital, DE, VIA, PARA...
  ///////////////////////////////////////////////////////////////////////////////////

  async obtenerPermisosHaciaUnidades(
    idOrigen: string[],
    tipoOrigen: TipoPermisosDerivacionEnum,
    filtro?: string,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(Cargo)
      : this.dataSource.getRepository(Cargo)

    const query = repo
      .createQueryBuilder('cargo')
      .innerJoin('cargo.organismo', 'organismo', 'organismo.estado = :estado', {
        estado: OrganismoEstado.ACTIVO,
      })
      .innerJoin(
        PermisoDerivacion,
        'permisoDerivacion',
        `
        permisoDerivacion.idOrigen IN (:...idOrigen) and
        permisoDerivacion.tipoOrigen = :tipoOrigen and
        organismo.mpath like concat('%.', permisoDerivacion.idDestino, '.%') and 
        permisoDerivacion.tipoDestino = :tipoDestino
        `,
        {
          idOrigen,
          tipoOrigen,
          tipoDestino: TipoPermisosDerivacionEnum.UNIDAD,
        }
      )
      .innerJoin(
        'cargo.usuarioCargo',
        'usuarioCargo',
        'usuarioCargo.estado IN (:...estadoUC)',
        {
          estadoUC: [UsuarioCargoEstado.ACTIVO],
        }
      )
      .innerJoin(
        'usuarioCargo.usuario',
        'usuario',
        'usuario.estado = :estado',
        {
          estado: UsuarioCargoEstado.ACTIVO,
        }
      )
      .innerJoin('usuario.persona', 'persona', 'persona.estado = :estado', {
        estado: UsuarioCargoEstado.ACTIVO,
      })
      .select([
        'cargo.id as "idCargo"',
        'cargo.nombre as "nombreCargo"',
        'cargo.id_organismo as "idOrganismo"',
        'cargo.tipo as "tipoCargo"',
        'permisoDerivacion.id as "idPermisoDerivacion"',
        'usuarioCargo.id as "idUsuarioCargo"',
        'usuarioCargo.tipoAsignacion as "tipoAsignacion"',
        'usuario.id as "idUsuario"',
        'persona.id as "idPersona"',
        'persona.nombres as "nombresPersona"',
        'persona.primer_apellido as "primerApellidoPersona"',
        'persona.segundo_apellido as "segundoApellidoPersona"',
        'persona.foto_perfil as "fotoPerfil"',
        'persona.genero as "genero"',
        'organismo.id as "idOrganismo"',
      ])
      .where('cargo.estado = :estado', {
        estado: CargoEstado.ACTIVO,
      })

    if (filtro) {
      this.whereUnaccentMultiple(query, [
        {
          campo: 'cargo.nombre',
          alias: 'nombreCargo',
          filtro,
        },
        {
          campo: `CONCAT(' ', persona.nombres, ' ', persona.primerApellido, ' ', persona.segundoApellido)`,
          alias: 'nombrePersona',
          filtro,
        },
      ])
    }

    return await query.getRawMany()
  }

  async obtenerPermisosHaciaCargos(
    idOrigen: string[],
    tipoOrigen: TipoPermisosDerivacionEnum,
    filtro?: string,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(Cargo)
      : this.dataSource.getRepository(Cargo)

    const query = repo
      .createQueryBuilder('cargo')
      .innerJoin(
        PermisoDerivacion,
        'permisoDerivacion',
        `
        permisoDerivacion.idOrigen IN (:...idOrigen) and
        permisoDerivacion.tipoOrigen = :tipoOrigen and
        permisoDerivacion.idDestino = cargo.id and 
        permisoDerivacion.tipoDestino = :tipoDestino
        `,
        {
          idOrigen,
          tipoOrigen,
          tipoDestino: TipoPermisosDerivacionEnum.CARGO,
        }
      )
      .innerJoin(
        'cargo.usuarioCargo',
        'usuarioCargo',
        'usuarioCargo.estado IN (:...estadoUC)',
        {
          estadoUC: [UsuarioCargoEstado.ACTIVO],
        }
      )
      .innerJoin(
        'usuarioCargo.usuario',
        'usuario',
        'usuario.estado = :estado',
        {
          estado: UsuarioCargoEstado.ACTIVO,
        }
      )
      .innerJoin('usuario.persona', 'persona', 'persona.estado = :estado', {
        estado: UsuarioCargoEstado.ACTIVO,
      })
      .select([
        'cargo.id as "idCargo"',
        'cargo.nombre as "nombreCargo"',
        'cargo.id_organismo as "idOrganismo"',
        'cargo.tipo as "tipoCargo"',
        'permisoDerivacion.id as "idPermisoDerivacion"',
        'usuarioCargo.id as "idUsuarioCargo"',
        'usuarioCargo.tipoAsignacion as "tipoAsignacion"',
        'usuario.id as "idUsuario"',
        'persona.id as "idPersona"',
        'persona.nombres as "nombresPersona"',
        'persona.primer_apellido as "primerApellidoPersona"',
        'persona.segundo_apellido as "segundoApellidoPersona"',
        'persona.foto_perfil as "fotoPerfil"',
        'persona.genero as "genero"',
      ])
      .where('cargo.estado = :estado', {
        estado: CargoEstado.ACTIVO,
      })

    if (filtro) {
      this.whereUnaccentMultiple(query, [
        {
          campo: 'cargo.nombre',
          alias: 'nombreCargo',
          filtro,
        },
        {
          campo: `CONCAT(' ', persona.nombres, ' ', persona.primerApellido, ' ', persona.segundoApellido)`,
          alias: 'nombrePersona',
          filtro,
        },
      ])
    }

    return await query.getRawMany()
  }

  async obtenerPermisosHaciaVentanillasFisicas(
    idOrigen: string[],
    tipoOrigen: TipoPermisosDerivacionEnum,
    filtro?: string,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(Ventanilla)
      : this.dataSource.getRepository(Ventanilla)

    const query = repo
      .createQueryBuilder('ventanilla')
      .innerJoin(
        PermisoDerivacion,
        'permisoDerivacion',
        `
        permisoDerivacion.idOrigen IN (:...idOrigen) and
        permisoDerivacion.tipoOrigen = :tipoOrigen and 
        permisoDerivacion.idDestino = ventanilla.id and 
        permisoDerivacion.tipoDestino = :tipoDestino
        `,
        {
          idOrigen,
          tipoOrigen,
          tipoDestino: TipoPermisosDerivacionEnum.VENTANILLA,
        }
      )
      .select([
        'ventanilla.id as "idVentanilla"',
        'ventanilla.nombre as "nombreVentanilla"',
        'ventanilla.direccion as "direccionVentanilla"',
        'ventanilla.tipo as "tipoVentanilla"',
        'permisoDerivacion.id as "idPermisoDerivacion"',
      ])
      .where('ventanilla.estado = :estado', {
        estado: VentanillaEstado.ACTIVO,
      })

    if (filtro) {
      this.whereUnaccent(query, `ventanilla.nombre`, filtro, 'nombres')
    }

    return await query.getRawMany()
  }

  async obtenerPermisosHaciaGestoresCorrespondencia(
    idOrigen: string[],
    tipoOrigen: TipoPermisosDerivacionEnum,
    filtro?: string,
    transaction?: EntityManager
  ) {
    const repo = transaction
      ? transaction.getRepository(GestorCorrespondencia)
      : this.dataSource.getRepository(GestorCorrespondencia)

    const query = repo
      .createQueryBuilder('gestorCorrespondencia')
      .innerJoin(
        PermisoDerivacion,
        'permisoDerivacion',
        `
        permisoDerivacion.idOrigen IN (:...idOrigen) and
        permisoDerivacion.tipoOrigen = :tipoOrigen and 
        permisoDerivacion.idDestino = gestorCorrespondencia.id and 
        permisoDerivacion.tipoDestino = :tipoDestino
        `,
        {
          idOrigen,
          tipoOrigen,
          tipoDestino: TipoPermisosDerivacionEnum.GESTOR_CORRESPONDENCIA,
        }
      )
      .select([
        'gestorCorrespondencia.id as "idGestorCorrespondencia"',
        'gestorCorrespondencia.nombre as "nombreGestorCorrespondencia"',
        'permisoDerivacion.id as "idPermisoDerivacion"',
      ])
      .where('gestorCorrespondencia.estado = :estado', {
        estado: VentanillaEstado.ACTIVO,
      })

    if (filtro) {
      this.whereUnaccent(
        query,
        `gestorCorrespondencia.nombre`,
        filtro,
        'nombres'
      )
    }

    return await query.getRawMany()
  }

  ///////////////////////////////////////////////////////////////////////////////////
  // END: Sección Permisos configurados - para ventanilla digital, DE, VIA, PARA...
  ///////////////////////////////////////////////////////////////////////////////////
}
