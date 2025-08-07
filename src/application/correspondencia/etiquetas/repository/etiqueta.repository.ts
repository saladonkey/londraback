import { Injectable } from '@nestjs/common'
import { BaseRepository } from '../../../../common/base'
import { Etiqueta } from '../entity'
import { DataSource, DeepPartial, EntityManager } from 'typeorm'
import { ParticipanteHojaRuta } from '../../hojas-ruta/entity'

@Injectable()
export class EtiquetaRepository extends BaseRepository<Etiqueta> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, Etiqueta)
  }

  async crear(
    datos: {
      nombre: string
      color: string
      idUsuario: string
      idRol: string
      idEtiquetaPadre: string | null
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: DeepPartial<Etiqueta> = new Etiqueta({
      nombre: datos.nombre,
      color: datos.color,
      idUsuario: datos.idUsuario,
      idRol: datos.idRol,
      idEtiquetaPadre: datos.idEtiquetaPadre,
      padre: datos.idEtiquetaPadre
        ? new Etiqueta({ id: datos.idEtiquetaPadre })
        : null,
      usuarioCreacion: usuarioAuditoria,
    })
    return await this.dbTreeCrearRegistro(datosGuardar, transaction)
  }

  async actualizar(
    idEtiqueta: string,
    datos: {
      nombre: string
      color: string
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar: DeepPartial<Etiqueta> = new Etiqueta({
      nombre: datos.nombre,
      color: datos.color,
      usuarioModificacion: usuarioAuditoria,
    })

    return await this.dbActualizarRegistro(
      { id: idEtiqueta },
      datosGuardar,
      transaction
    )
  }

  async cambiarPadre(
    idEtiquetaHijo: string,
    idEtiquetaPadreNuevo: string | null,
    transaction?: EntityManager
  ) {
    const repository = (transaction || this.dataSource).getRepository(Etiqueta)

    // Obtener la entidad hija
    const childEntity = await repository.findOne({
      where: { id: idEtiquetaHijo },
    })
    if (!childEntity) {
      throw new Error('Child entity not found')
    }

    // Obtener la nueva entidad padre
    const newParentEntity = idEtiquetaPadreNuevo
      ? await repository.findOne({
          where: { id: idEtiquetaPadreNuevo },
        })
      : null

    // Asignar el nuevo padre
    childEntity.padre = newParentEntity
    await repository.save(childEntity)
  }

  async listarPorUsuario(idUsuario: string, rolAuditoria: string) {
    const query = this.dataSource
      .getRepository(Etiqueta)
      .createQueryBuilder('etiqueta')
      .select([
        'etiqueta.id',
        'etiqueta.nombre',
        'etiqueta.color',
        'etiqueta.idEtiquetaPadre',
      ])
      .where('etiqueta.idUsuario = :idUsuario', { idUsuario })
      .andWhere('etiqueta.idRol = :rolAuditoria', { rolAuditoria })
      .andWhere('etiqueta.idEtiquetaPadre IS NULL')
      .orderBy('etiqueta.nombre', 'ASC')

    return await query.getMany()
  }

  async listarHijos(etiqueta: Etiqueta) {
    const query = this.dbTreeObtenerRepo()
    return await query.findDescendantsTree(etiqueta)
  }

  async contar(etiquetas: string[]): Promise<number> {
    const query = this.dataSource
      .getRepository(ParticipanteHojaRuta)
      .createQueryBuilder('participanteHojaRuta')
      .innerJoinAndSelect(
        'participanteHojaRuta.etiquetaParticipanteHRList',
        'etiquetaParticipanteHRList',
        'etiquetaParticipanteHRList.idEtiqueta IN (:...etiquetas)',
        { etiquetas }
      )

    return await query.getCount()
  }

  async buscarPorId(idEtiqueta: string, transaction?: EntityManager) {
    const query = (transaction || this.dataSource)
      .getRepository(Etiqueta)
      .createQueryBuilder('etiqueta')
      .select([
        'etiqueta.id',
        'etiqueta.idUsuario',
        'etiqueta.idRol',
        'etiqueta.idEtiquetaPadre',
      ])
      .where('etiqueta.id = :idEtiqueta', { idEtiqueta })

    return await query.getOne()
  }

  async obtenerMpath(idEtiqueta: string, transaction?: EntityManager) {
    const ds = transaction || this.dataSource

    const consulta = `
      SELECT mpath
      FROM ${process.env.DB_SCHEMA_HOJAS_RUTA}.etiquetas
      WHERE id = $1
      LIMIT 1
    `
    const result = await ds.query(consulta, [idEtiqueta])
    return result
  }

  async obtenerCantidadEtiquetasConDependenciaCircularDesdeMpath(
    mpathActual: string,
    idEtiquetaPadre: string,
    transaction?: EntityManager
  ) {
    const query = (transaction || this.dataSource)
      .getRepository(Etiqueta)
      .createQueryBuilder('etiqueta')
      .where('etiqueta.mpath like :mpath', { mpath: `${mpathActual}%` })
      .andWhere('etiqueta.id = :idEtiquetaPadre', {
        idEtiquetaPadre,
      })

    return await query.getCount()
  }

  async eliminar(etiqueta: Etiqueta, transaction?: EntityManager) {
    return await this.dbTreeObtenerRepo(transaction)
      .createDescendantsQueryBuilder('etiquetas', 'etiquetas', etiqueta)
      .delete()
      .execute()
  }

  async buscarPorNombre(
    consulta: {
      nombre: string
      idUsuario: string
      idRol: string
      idEtiquetaPadre: string | null
    },
    transaction?: EntityManager
  ) {
    const query = (transaction || this.dataSource)
      .getRepository(Etiqueta)
      .createQueryBuilder('etiqueta')
      .select([
        'etiqueta.id',
        'etiqueta.idUsuario',
        'etiqueta.idRol',
        'etiqueta.idEtiquetaPadre',
      ])
      .where('etiqueta.nombre = :nombre', {
        nombre: consulta.nombre,
      })
      .andWhere('etiqueta.idUsuario = :idUsuario', {
        idUsuario: consulta.idUsuario,
      })
      .andWhere('etiqueta.idRol = :idRol', {
        idRol: consulta.idRol,
      })

    if (consulta.idEtiquetaPadre) {
      query.andWhere('etiqueta.idEtiquetaPadre = :idEtiquetaPadre', {
        idEtiquetaPadre: consulta.idEtiquetaPadre,
      })
    }

    if (!consulta.idEtiquetaPadre) {
      query.andWhere('etiqueta.idEtiquetaPadre IS NULL')
    }

    return await query.getOne()
  }
}
