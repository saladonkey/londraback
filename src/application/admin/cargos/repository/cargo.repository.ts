import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { Cargo } from '../entity'
import { BaseRepository } from '../../../../common/base'
import { CargoEstado } from '../constant'
import { ParamTipoCargo } from '../../../../common/constants/parametro.enum'

@Injectable()
export class CargoRepository extends BaseRepository<Cargo> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, Cargo)
  }

  async crear(
    datos: Partial<Cargo>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new Cargo({
      ...datos,
      usuarioCreacion: usuarioAuditoria,
    })
    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async actualizar(
    id: string,
    datos: Partial<Cargo>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new Cargo({
      ...datos,
      usuarioModificacion: usuarioAuditoria,
    })
    return await this.dbActualizarRegistro({ id }, datosGuardar, transaction)
  }

  // Obtiene todos los cargos activos dentro de un organismo
  async obtenerCargosPorOrganismo(
    idOrganismo: string,
    excluirJefes = false,
    transaction?: EntityManager
  ) {
    const query = (transaction || this.dataSource)
      .getRepository(Cargo)
      .createQueryBuilder('cargo')
      .select(['cargo.id', 'cargo.nombre', 'cargo.tipo'])
      .where('cargo.idOrganismo = :idOrganismo', { idOrganismo })
      .andWhere('cargo.estado = :estado', {
        estado: CargoEstado.ACTIVO,
      })

    if (excluirJefes) {
      query.andWhere('cargo.tipo = :tipoCargo', {
        tipoCargo: ParamTipoCargo.OPERATIVO,
      })
    }

    return await query.getMany()
  }

  /**
   * Devuelve todos los cargos activos y jerárquicos(jefes), puede ser a nivel nacional o regional
   * @param {String} idRegional - Identificador de la Regional, si se envía null entonces ha de considerar todas las regionales
   * @param transaction
   */
  async obtenerCargosJerarquicosTodosLosNiveles(
    idRegional: string | null,
    transaction?: EntityManager
  ) {
    const query = (transaction || this.dataSource)
      .getRepository(Cargo)
      .createQueryBuilder('cargo')
      .select([
        'cargo.id as id',
        'cargo.nombre as nombre',
        'cargo.tipo as tipo',
      ])
      .where('cargo.estado = :estado', {
        estado: CargoEstado.ACTIVO,
      })
      .andWhere('cargo.tipo != :tipoCargo', {
        tipoCargo: ParamTipoCargo.OPERATIVO,
      })

    if (idRegional) {
      query
        .innerJoinAndSelect('cargo.organismo', 'organismo')
        .innerJoinAndSelect('organismo.organismoRegional', 'organismoRegional')
        .addSelect('organismo.id as "idOrganismo"')
        .andWhere('organismoRegional.idRegional = :idRegional', {
          idRegional,
        })
    }

    return await query.getRawMany()
  }

  /**
   * Devuelve todos los cargos activos y jerárquicos de primer nivel
   * @example Jefe, Gerente de LP, CBBA y SCZ
   * @param idOrganismoInicial
   * @param transaction
   * @returns
   */
  async obtenerCargosJerarquicosSoloDePrimerNivel(
    idOrganismoInicial: string,
    transaction?: EntityManager
  ) {
    const query = (transaction || this.dataSource)
      .getRepository(Cargo)
      .createQueryBuilder('cargo')
      .innerJoinAndSelect('cargo.organismo', 'organismo')
      .select([
        'cargo.id as id',
        'cargo.nombre as nombre',
        'cargo.tipo as tipo',
      ])
      .where('cargo.estado = :estado', {
        estado: CargoEstado.ACTIVO,
      })
      .andWhere('cargo.tipo != :tipoCargo', {
        tipoCargo: ParamTipoCargo.OPERATIVO,
      })
      .andWhere('organismo.idOrganismoPadre = :idOrganismoInicial', {
        idOrganismoInicial,
      })

    return await query.getRawMany()
  }
}
