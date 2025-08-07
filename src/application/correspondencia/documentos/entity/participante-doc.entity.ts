import dotenv from 'dotenv'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { UtilService } from '../../../../common/lib/util.service'
import { Documento } from './documento.entity'
import { Revision } from '../../revisiones-doc/entity'
import { FirmaAprobArchivoAdjunto } from '../../aprobaciones-firmas/entity'
import { FirmaAprobDocumento } from '../../aprobaciones-firmas/entity'
import { Usuario } from '../../../../core/usuario/entity/usuario.entity'
import { Cargo } from '../../../admin/cargos/entity'
import { EstadoParticipanteDoc } from '../constant'
import {
  ParamBandeja,
  ParamTipoParticipacionDoc,
} from '../../../../common/constants/parametro.enum'
import { Parametro } from '../../../parametricas/entity'

dotenv.config()

@Check(UtilService.buildStatusCheck(EstadoParticipanteDoc))
@Entity({
  name: 'participantes_doc',
  schema: process.env.DB_SCHEMA_DOCUMENTOS,
})
@Unique('uk_participante_doc', [
  'tipoParticipacion',
  'idUsuario',
  'idDocumento',
  'idCargo',
])
export class ParticipanteDoc extends AuditoriaEntity {
  @PrimaryGeneratedColumn({ type: 'bigint', name: 'id' })
  id: string

  @Column({
    name: 'param_tipo_participacion_doc',
    type: 'varchar',
    length: 50,
    nullable: false,
    comment: 'Tipo de participación del usuario en el documento',
  })
  @Check(
    UtilService.buildCheck(
      'param_tipo_participacion_doc',
      ParamTipoParticipacionDoc
    )
  )
  tipoParticipacion: ParamTipoParticipacionDoc

  @Column({
    name: 'orden_participacion',
    type: 'integer',
    nullable: false,
    default: 0,
    comment: 'Orden de participación del usuario en el documento',
  })
  ordenParticipacion: number

  @Column({
    name: 'id_usuario',
    type: 'bigint',
    nullable: false,
    comment: 'Identificador del usuario que participa en el documento',
  })
  idUsuario: string

  @Column({
    name: 'id_cargo',
    type: 'bigint',
    nullable: true,
    comment: 'Identificador del cargo que participa en el documento',
  })
  idCargo: string | null

  @Column({
    type: 'boolean',
    name: 'participante_interino',
    nullable: true,
    comment: `Indica si el participante tiene cargo interino o no`,
  })
  participanteInterino?: boolean | null

  @Column({
    name: 'id_documento',
    type: 'bigint',
    nullable: false,
    comment: 'Identificador del documento',
  })
  idDocumento: string

  @Column({
    name: 'param_bandeja',
    length: 50,
    type: 'varchar',
    comment: `Bandeja en la que se encuentra el documento (${ParamBandeja.toString()})`,
  })
  @Check(UtilService.buildCheck('param_bandeja', ParamBandeja))
  bandeja: ParamBandeja

  @ManyToOne(() => Usuario, (usuario) => usuario.participanteDocList)
  @JoinColumn({
    name: 'id_usuario',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_participante_id_usuario',
  })
  usuario: Usuario

  @ManyToOne(() => Cargo, (cargo) => cargo.participanteDocList)
  @JoinColumn({
    name: 'id_cargo',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_participante_id_cargo',
  })
  cargo: Cargo

  @ManyToOne(() => Documento, (documento) => documento.participantes, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'id_documento',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_participante_id_documento',
  })
  documento: Documento

  @OneToMany(() => FirmaAprobDocumento, (firma) => firma.participanteDoc)
  firmaAprobDocumentoList: FirmaAprobDocumento[]

  @OneToMany(() => FirmaAprobArchivoAdjunto, (firma) => firma.participanteDoc)
  firmaAprobArchivoAdjuntoList: FirmaAprobArchivoAdjunto[]

  @OneToMany(() => Revision, (rev) => rev.participanteDoc)
  revisionList: Revision[]

  @ManyToOne(() => Parametro, (param) => param.participacionesDoc_B)
  @JoinColumn({
    name: 'param_bandeja',
    referencedColumnName: 'codigo',
    foreignKeyConstraintName: 'FK_participante_param_bandeja',
  })
  paramBandeja: Parametro

  @ManyToOne(() => Parametro, (param) => param.participacionesDoc_TP)
  @JoinColumn({
    name: 'param_tipo_participacion_doc',
    referencedColumnName: 'codigo',
    foreignKeyConstraintName: 'FK_participante_param_tipo_participacion_doc',
  })
  paramTipoParticipacionDoc: Parametro

  constructor(data?: Partial<ParticipanteDoc>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || EstadoParticipanteDoc.ACTIVO
  }
}
