import { Injectable } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { BaseRepository } from '../../../../common/base'
import { Revision } from '../entity'
import { EstadoRevision } from '../contant'
import dayjs from 'dayjs'
import { GrupoParam } from '../../../../common/constants/parametro.enum'

@Injectable()
export class RevisionRepository extends BaseRepository<Revision> {
  constructor(protected dataSource: DataSource) {
    super(dataSource, Revision)
  }

  async crearRevision(
    datos: Partial<Revision>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosGuardar = new Revision({
      ...datos,
      usuarioCreacion: usuarioAuditoria,
    })
    return await this.dbCrearRegistro(datosGuardar, transaction)
  }

  async marcarVistoBueno(
    idRevision: string,
    datos: {
      estado: EstadoRevision
      fechaRevision: Date
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosActualizar = new Revision({
      estado: datos.estado,
      fechaRevision: datos.fechaRevision,
      usuarioModificacion: usuarioAuditoria,
    })
    return await this.dbActualizarRegistro(
      { id: idRevision },
      datosActualizar,
      transaction
    )
  }

  async marcarVistoBuenoDocumentoMasivo(
    idRevision: string,
    datos: {
      estado: EstadoRevision
      fechaAsignacion: Date
      fechaRevision: Date
    },
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosActualizar = new Revision({
      estado: datos.estado,
      fechaRevision: datos.fechaRevision,
      fechaAsignacion: datos.fechaAsignacion,
      usuarioModificacion: usuarioAuditoria,
    })
    return await this.dbActualizarRegistro(
      { id: idRevision },
      datosActualizar,
      transaction
    )
  }

  async listarRevisionesPorDocumento(
    idDocumento: string,
    cicloActual: number | undefined,
    transaction?: EntityManager
  ) {
    const repo = this.dbObtenerRepo(transaction)

    const query = repo
      .createQueryBuilder('revision')
      .leftJoinAndSelect('revision.participanteDoc', 'participanteDoc')
      .leftJoinAndSelect(
        'participanteDoc.paramTipoParticipacionDoc',
        'paramTipoParticipacionDoc',
        'paramTipoParticipacionDoc.grupo = :grupoPart',
        { grupoPart: GrupoParam.TIPO_PARTICIPACION_DOC }
      )
      .leftJoinAndSelect('participanteDoc.usuario', 'usuario')
      .leftJoinAndSelect('participanteDoc.cargo', 'cargo')
      .leftJoinAndSelect('usuario.persona', 'persona')
      .leftJoinAndSelect('revision.revisionDoc', 'revisionDoc')
      .leftJoinAndSelect(
        'participanteDoc.firmaAprobDocumentoList',
        'firmaAprobDocumentoList',
        'firmaAprobDocumentoList.idParticipanteDoc = participanteDoc.id AND firmaAprobDocumentoList.idDocumento = :idDocumento'
      )
      .select([
        'revision.id',
        'revision.ordenParticipacion',
        'revision.fechaAsignacion',
        'revision.fechaRevision',
        'revision.estado',
        'revision.observacion',
        'revision.nroCiclo',
        'revision.idParticipanteDoc',
        'participanteDoc.id',
        'participanteDoc.idUsuario',
        'participanteDoc.tipoParticipacion',
        'participanteDoc.idCargo',
        'participanteDoc.participanteInterino',
        'paramTipoParticipacionDoc.nombre',
        'usuario.id',
        'persona.id',
        'persona.nombres',
        'persona.genero',
        'persona.primerApellido',
        'persona.segundoApellido',
        'persona.fotoPerfil',
        'cargo.id',
        'cargo.nombre',
        'firmaAprobDocumentoList.id',
        'firmaAprobDocumentoList.idParticipanteDoc',
        'firmaAprobDocumentoList.estado',
        'firmaAprobDocumentoList.fechaFirmaAprobacion',
      ])
      .where('revisionDoc.idDocumento = :idDocumento', { idDocumento })
      .orderBy('revision.id', 'ASC')

    if (cicloActual) {
      query.andWhere('revision.nroCiclo = :cicloActual', { cicloActual })
    }

    return await query.getMany()
  }

  async registrarObservacion(
    idRevision: string,
    observacion: Record<string, string>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const repo = this.dbObtenerRepo(transaction)

    const datosActualizar = new Revision({
      observacion: observacion,
      estado: EstadoRevision.OBSERVADO,
      fechaRevision: dayjs().toDate(),
      usuarioModificacion: usuarioAuditoria,
    })

    const query = repo
      .createQueryBuilder('revision')
      .update(Revision)
      .set(datosActualizar)
      .where({ id: idRevision })

    return await query.execute()
  }

  async actualizarRevision(
    idRevision: string,
    datos: Partial<Revision>,
    usuarioAuditoria: string,
    transaction?: EntityManager
  ) {
    const datosActualizar = new Revision({
      ...datos,
      usuarioModificacion: usuarioAuditoria,
    })
    return await this.dbActualizarRegistro(
      { id: idRevision },
      datosActualizar,
      transaction
    )
  }
}
