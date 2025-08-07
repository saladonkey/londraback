import dotenv from 'dotenv'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  JoinColumn,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'
import { UtilService } from '../../../../common/lib/util.service'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { EstadoRevisionDoc } from '../contant'
import { Documento } from '../../documentos/entity'
import { Revision } from './revision.entity'

dotenv.config()

@Check(UtilService.buildStatusCheck(EstadoRevisionDoc))
@Entity({
  name: 'revisiones_doc',
  schema: process.env.DB_SCHEMA_DOCUMENTOS,
})
export class RevisionDoc extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Identificador de la tabla de RevisionDoc',
  })
  id: string

  @Column({
    type: 'integer',
    name: 'ciclo_actual',
    nullable: false,
    default: 0,
    comment:
      'Ciclo actual del documento para saber en que ronda de aprobación se encuentra',
  })
  cicloActual: number

  @Column({
    type: 'bigint',
    name: 'id_documento',
    comment: 'Clave foránea de la tabla Documento',
  })
  idDocumento: string

  @OneToOne(() => Documento, (doc) => doc.revisionDoc)
  @JoinColumn({ name: 'id_documento', referencedColumnName: 'id' })
  documento: Documento

  @OneToMany(() => Revision, (rev) => rev.revisionDoc)
  revisiones: Revision[]

  constructor(data?: Partial<RevisionDoc>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || EstadoRevisionDoc.ACTIVO
  }
}
