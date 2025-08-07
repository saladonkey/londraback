import { EstadoFirmaAprobDocumento } from '../constant'
import { UtilService } from '../../../../common/lib/util.service'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'
import dotenv from 'dotenv'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { ArchivoAdjunto } from '../../documentos/entity'
import { ParticipanteDoc } from '../../documentos/entity'
import { ParamValidezLegal } from '../../../../common/constants/parametro.enum'

dotenv.config()

@Check(UtilService.buildStatusCheck(EstadoFirmaAprobDocumento))
@Entity({
  name: 'firmas_aprob_archivo_adjunto',
  schema: process.env.DB_SCHEMA_DOCUMENTOS,
})
export class FirmaAprobArchivoAdjunto extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla FirmaAprobacionArchivoAdj',
  })
  id: string

  @Column({
    type: 'timestamp without time zone',
    name: 'fecha_firma_aprobacion',
    nullable: true,
    comment: 'Fecha de firma o aprobación del archivo adjunto',
  })
  fechaFirmaAprobacion: Date

  @Index()
  @Column({
    name: 'param_validez_legal',
    length: 50,
    type: 'varchar',
    nullable: false,
    comment: `Validez legal del archivo adjunto (${ParamValidezLegal.toString()})`,
  })
  validezLegal: ParamValidezLegal

  @Column({
    name: 'codigo_solicitud_aprobacion',
    type: 'uuid',
    nullable: true,
    default: null,
    comment:
      'Código (id_transaction) creado para la solicitud de aprobación de documento con Ciudadanía Digital',
  })
  codigoSolicitudAprobacion: string | null

  @Column({
    type: 'bigint',
    name: 'id_archivo_adjunto',
    unique: true,
    nullable: false,
    comment: 'Clave foránea de la tabla ArchivoAdjunto',
  })
  idArchivoAdjunto: string

  @Column({
    type: 'bigint',
    name: 'id_participante_doc',
    nullable: false,
    comment: 'Clave foránea de la tabla ParticipanteDoc',
  })
  idParticipanteDoc: string

  @ManyToOne(() => ArchivoAdjunto, (adjunto) => adjunto.firmaAprobList)
  @JoinColumn({ name: 'id_archivo_adjunto', referencedColumnName: 'id' })
  archivoAdjunto: ArchivoAdjunto

  @ManyToOne(() => ParticipanteDoc, (part) => part.firmaAprobArchivoAdjuntoList)
  @JoinColumn({ name: 'id_participante_doc', referencedColumnName: 'id' })
  participanteDoc: ParticipanteDoc

  constructor(data?: Partial<FirmaAprobArchivoAdjunto>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || EstadoFirmaAprobDocumento.PENDIENTE
  }
}
