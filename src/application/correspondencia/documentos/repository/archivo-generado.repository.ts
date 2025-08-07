import { Injectable } from '@nestjs/common'
import { BaseRepository } from '../../../../common/base'
import { ArchivoGenerado, HistoricoArchivoGenerado } from '../entity'
import { DataSource, EntityManager, Repository } from 'typeorm'
import { InjectRepository } from '@nestjs/typeorm'
import { EstadoDocumento } from '../constant'

@Injectable()
export class ArchivoGeneradoRepository extends BaseRepository<ArchivoGenerado> {
  constructor(
    protected dataSource: DataSource,
    @InjectRepository(HistoricoArchivoGenerado)
    private historicoRepository: Repository<HistoricoArchivoGenerado>
  ) {
    super(dataSource, ArchivoGenerado)
  }

  async crear(
    datos: Partial<ArchivoGenerado>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new ArchivoGenerado({
      ...datos,
      usuarioCreacion: usuarioAuditoria,
    })
    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async buscarArchivoPorDocumento(
    idDocumento: string,
    transaction?: EntityManager
  ) {
    return await this.dbBuscarRegistro(
      {
        where: { idDocumento },
      },
      transaction
    )
  }

  async buscarArchivoPorId(id: string, transaction?: EntityManager) {
    return await this.dbObtenerRepo(transaction).findOne({
      where: { id },
    })
  }

  async actualizarHashArchivo(
    id: string,
    hashArchivo: string,
    usuarioAuditoria,
    transaction?: EntityManager
  ) {
    const actualizacion = new ArchivoGenerado({
      hashArchivo,
      usuarioModificacion: usuarioAuditoria,
    })
    return await this.dbActualizarRegistro({ id }, actualizacion, transaction)
  }

  async buscarPorHashArchivo(hashArchivo: string) {
    return await this.dbBuscarRegistro({ where: { hashArchivo } })
  }

  async buscarInformacionPorId(idArchivo: string) {
    return await this.dbObtenerRepo()
      .createQueryBuilder('archivoGenerado')
      .leftJoinAndSelect(
        'archivoGenerado.documento',
        'documento',
        'documento.estado != :estadoDocEliminado',
        {
          estadoDocEliminado: EstadoDocumento.ELIMINADO,
        }
      )
      .leftJoinAndSelect('documento.cite', 'cite')
      .leftJoinAndSelect('documento.firmaAprobList', 'firmaAprobado')
      .leftJoinAndSelect('documento.plantillaDoc', 'plantillaDoc')
      .leftJoinAndSelect('firmaAprobado.participanteDoc', 'participanteDoc')
      .leftJoinAndSelect('participanteDoc.cargo', 'cargo')
      .leftJoinAndSelect('participanteDoc.usuario', 'usuario')
      .leftJoinAndSelect('usuario.persona', 'persona')
      .select([
        'archivoGenerado.nombreFisico',
        'documento.estado',
        'cite.cite',
        'firmaAprobado.estado',
        'firmaAprobado.fechaFirmaAprobacion',
        'firmaAprobado.codigoSolicitudAprobacion',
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
      .where('archivoGenerado.id = :idArchivo', { idArchivo })
      .getOne()
  }

  async buscarPorHashArchivoHistorico(hashArchivo: string) {
    return await this.historicoRepository.findOne({ where: { hashArchivo } })
  }

  async buscarArchivoPorNombre(
    nombreFisico: string,
    transaction?: EntityManager
  ) {
    const query = this.dbObtenerRepo(transaction)
      .createQueryBuilder('archivoGenerado')
      .select([
        'archivoGenerado.id',
        'archivoGenerado.nombreFisico',
        'archivoGenerado.idDocumento',
      ])
      .where('archivoGenerado.nombreFisico = :nombreFisico', { nombreFisico })

    return await query.getOne()
  }
}
