import dotenv from 'dotenv'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'
import { ParticipanteDoc } from '../../documentos/entity'
import { UtilService } from '../../../../common/lib/util.service'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { EstadoRevision } from '../contant'
import { RevisionDoc } from './revision-doc.entity'

dotenv.config()

@Check(UtilService.buildStatusCheck(EstadoRevision))
@Entity({
  name: 'revisiones',
  schema: process.env.DB_SCHEMA_DOCUMENTOS,
})
export class Revision extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Identificador de la tabla de Revision',
  })
  id: string

  @Column({
    name: 'orden_participacion',
    type: 'integer',
    nullable: false,
    default: 0,
    comment: 'Orden de participación del participante en el documento',
  })
  ordenParticipacion: number

  @Column({
    name: 'fecha_asignacion',
    type: 'timestamp without time zone',
    nullable: false,
    default: () => 'now()',
    comment: 'Fecha de asignación de la revisión',
  })
  fechaAsignacion: Date

  @Column({
    name: 'fecha_revision',
    type: 'timestamp without time zone',
    nullable: true,
    default: null,
    comment: 'Fecha de revisión del documento',
  })
  fechaRevision: Date | null

  @Column({
    type: 'jsonb',
    nullable: true,
    comment: 'Observación de la revisión',
  })
  observacion: { [key: string]: string } | null

  @Column({
    type: 'integer',
    nullable: false,
    name: 'nro_ciclo',
    default: 0,
    comment:
      'Número de ciclo de revisión (cada observación genera un nuevo ciclo)',
  })
  nroCiclo: number

  @Column({
    name: 'id_participante_doc',
    type: 'bigint',
    nullable: false,
    comment: 'Identificador del participante del documento',
  })
  idParticipanteDoc: string

  @Column({
    type: 'bigint',
    name: 'id_revision_doc',
    comment: 'Clave foránea de la tabla Revision Documento',
  })
  idRevisionDoc: string

  @ManyToOne(() => ParticipanteDoc, (part) => part.revisionList)
  @JoinColumn({ name: 'id_participante_doc', referencedColumnName: 'id' })
  participanteDoc: ParticipanteDoc

  @ManyToOne(() => RevisionDoc, (rev) => rev.revisiones)
  @JoinColumn({ name: 'id_revision_doc', referencedColumnName: 'id' })
  revisionDoc: RevisionDoc

  constructor(data?: Partial<Revision>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || EstadoRevision.PENDIENTE
  }
}
