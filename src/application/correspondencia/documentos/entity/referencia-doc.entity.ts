import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm'
import dotenv from 'dotenv'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { UtilService } from '../../../../common/lib/util.service'
import { Documento } from './documento.entity'
import { EstadoReferenciaDoc } from '../constant'
dotenv.config()

@Check(UtilService.buildStatusCheck(EstadoReferenciaDoc))
@Entity({
  name: 'referencias_doc',
  schema: process.env.DB_SCHEMA_DOCUMENTOS,
})
@Unique('uk_referencia_doc', ['idDocumento', 'idDocumentoReferencia'])
export class ReferenciaDoc extends AuditoriaEntity {
  @PrimaryGeneratedColumn({ type: 'bigint', name: 'id' })
  id: string

  @Column({ name: 'id_documento', type: 'bigint', nullable: false })
  idDocumento: string

  @Column({ name: 'id_documento_referencia', type: 'bigint', nullable: false })
  idDocumentoReferencia: string

  @ManyToOne(() => Documento, (doc) => doc.referencias)
  @JoinColumn({ name: 'id_documento', referencedColumnName: 'id' })
  documento: Documento

  @ManyToOne(() => Documento, (doc) => doc.referenciadoList)
  @JoinColumn({ name: 'id_documento_referencia', referencedColumnName: 'id' })
  documentoReferencia: Documento

  constructor(data?: Partial<ReferenciaDoc>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || EstadoReferenciaDoc.ACTIVO
  }
}
