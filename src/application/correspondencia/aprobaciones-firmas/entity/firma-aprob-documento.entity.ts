import dotenv from 'dotenv'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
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
  Unique,
} from 'typeorm'
import { Documento } from '../../documentos/entity'
import { ParticipanteDoc } from '../../documentos/entity'
import { EstadoFirmaAprobDocumento } from '../constant'
import { ParamValidezLegal } from '../../../../common/constants/parametro.enum'
import { Parametro } from '../../../parametricas/entity'

dotenv.config()

@Check(UtilService.buildStatusCheck(EstadoFirmaAprobDocumento))
@Entity({
  name: 'firmas_aprob_documento',
  schema: process.env.DB_SCHEMA_DOCUMENTOS,
})
@Unique(['idDocumento', 'idParticipanteDoc'])
export class FirmaAprobDocumento extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla FirmaAprobDocumento',
  })
  id: string

  @Column({
    type: 'timestamp without time zone',
    name: 'fecha_firma_aprobacion',
    nullable: true,
    comment: 'Fecha de firma o aprobación del documento',
  })
  fechaFirmaAprobacion: Date

  @Index()
  @Column({
    name: 'param_validez_legal',
    length: 50,
    type: 'varchar',
    nullable: false,
    comment: `Validez legal del documento (${ParamValidezLegal.toString()})`,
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
    name: 'id_documento',
    nullable: false,
    comment: 'Clave foránea de la tabla Documento',
  })
  idDocumento: string

  @Column({
    type: 'bigint',
    name: 'id_participante_doc',
    nullable: false,
    comment: 'Clave foránea de la tabla ParticipanteDoc',
  })
  idParticipanteDoc: string

  @ManyToOne(() => Documento, (documento) => documento.firmaAprobList)
  @JoinColumn({ name: 'id_documento', referencedColumnName: 'id' })
  documento: Documento

  @ManyToOne(() => ParticipanteDoc, (part) => part.firmaAprobDocumentoList)
  @JoinColumn({ name: 'id_participante_doc', referencedColumnName: 'id' })
  participanteDoc: ParticipanteDoc

  @ManyToOne(() => Parametro, (param) => param.firmaAprobDocumentoList_VL)
  @JoinColumn({ name: 'param_validez_legal', referencedColumnName: 'codigo' })
  paramValidezLegal: Parametro

  constructor(data?: Partial<FirmaAprobDocumento>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || EstadoFirmaAprobDocumento.PENDIENTE
  }
}
