import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager, Repository } from 'typeorm'
import { BaseRepository } from '../../../../common/base'
import { ArchivoAdjunto, HistoricoArchivoAdjunto } from '../entity'
import { InjectRepository } from '@nestjs/typeorm'
import { EstadoDocumento } from '../constant'

@Injectable()
export class ArchivoAdjuntoRepository extends BaseRepository<ArchivoAdjunto> {
  constructor(
    protected dataSource: DataSource,
    @InjectRepository(HistoricoArchivoAdjunto)
    private historicoRepository: Repository<HistoricoArchivoAdjunto>
  ) {
    super(dataSource, ArchivoAdjunto)
  }

  async crear(
    datos: Partial<ArchivoAdjunto>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new ArchivoAdjunto({
      ...datos,
      usuarioCreacion: usuarioAuditoria,
    })
    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async buscarArchivosAdjuntosPorIdDocumento(
    idDocumento: string,
    transaction?: EntityManager
  ) {
    return await this.dbObtenerRepo(transaction)
      .createQueryBuilder('adjunto')
      .where('adjunto.idDocumento = :idDocumento', { idDocumento })
      .getMany()
  }

  async buscarArchivoPorId(id: string, transaction?: EntityManager) {
    return await this.dbObtenerRepo(transaction).findOne({
      where: { id },
    })
  }

  async buscarArchivoAdjuntoPorIdFirmaAprobacion(
    idFirmaAprobacion: string,
    transaction?: EntityManager
  ) {
    const repo = this.dbObtenerRepo(transaction)

    const query = repo
      .createQueryBuilder('archivoAdjunto')
      .innerJoin('archivoAdjunto.firmaAprobList', 'firmaAprobList')
      .select(['archivoAdjunto.id', 'archivoAdjunto.nombreFisico'])
      .where('firmaAprobList.id = :idfirmaAprobList', {
        idfirmaAprobList: idFirmaAprobacion,
      })

    return await query.getOne()
  }

  async actualizarHashArchivo(
    id: string,
    hashArchivo: string,
    usuarioAuditoria,
    transaction?: EntityManager
  ) {
    const actualizacion = new ArchivoAdjunto({
      hashArchivo,
      usuarioModificacion: usuarioAuditoria,
    })
    return await this.dbActualizarRegistro({ id }, actualizacion, transaction)
  }

  async buscarPorHashArchivo(hashArchivo: string) {
    return await this.dbObtenerRepo()
      .createQueryBuilder('archivoAdjunto')
      .where('archivoAdjunto.hashArchivo = :hashArchivo', { hashArchivo })
      .getMany()
  }

  async buscarInformacionPorId(idArchivo: string) {
    return await this.dbObtenerRepo()
      .createQueryBuilder('archivoAdjunto')
      .leftJoinAndSelect(
        'archivoAdjunto.documento',
        'documento',
        'documento.estado != :estadoDocEliminado',
        {
          estadoDocEliminado: EstadoDocumento.ELIMINADO,
        }
      )
      .leftJoinAndSelect('archivoAdjunto.firmaAprobList', 'listaAprobacion')
      .leftJoinAndSelect('listaAprobacion.participanteDoc', 'participanteDoc')
      .leftJoinAndSelect('participanteDoc.cargo', 'cargo')
      .leftJoinAndSelect('participanteDoc.usuario', 'usuario')
      .leftJoinAndSelect('usuario.persona', 'persona')
      .leftJoinAndSelect('documento.cite', 'cite')
      .leftJoinAndSelect('documento.plantillaDoc', 'plantillaDoc')
      .select([
        'archivoAdjunto.nombreFisico',
        'documento.estado',
        'cite.cite',
        'listaAprobacion.fechaFirmaAprobacion',
        'listaAprobacion.estado',
        'listaAprobacion.codigoSolicitudAprobacion',
        'plantillaDoc.id',
        'plantillaDoc.datosPlantilla',
        'participanteDoc.id',
        'cargo.nombre',
        'cargo.tipo',
        'usuario.id',
        'persona.nroDocumento',
        'persona.tipoDocumento',
        'persona.nombres',
        'persona.primerApellido',
        'persona.segundoApellido',
      ])
      .where('archivoAdjunto.id = :idArchivo', { idArchivo })
      .getOne()
  }

  async buscarPorHashArchivoHistorico(hashArchivo: string) {
    return await this.historicoRepository
      .createQueryBuilder('historicoArchivoAdjunto')
      .where('historicoArchivoAdjunto.hashArchivo = :hashArchivo', {
        hashArchivo,
      })
      .getMany()
  }

  async buscarArchivoAdjuntoPorNombre(
    nombreFisico: string,
    transaction?: EntityManager
  ) {
    return await this.dbBuscarRegistro(
      {
        where: { nombreFisico },
      },
      transaction
    )
  }
}
