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
import { EstadoReferenciaDocExterno } from '../constant'
import { SistemasExternosEnum } from '../../../../common/constants'
dotenv.config()

@Check('CHK_estado', UtilService.buildStatusCheck(EstadoReferenciaDocExterno))
@Entity({
  name: 'referencias_doc_externo',
  schema: process.env.DB_SCHEMA_DOCUMENTOS,
})
@Unique('uk_referencia_doc_externo', ['idDocumento', 'idDocumentoExterno'])
@Check('CHK_sistema', UtilService.buildCheck('sistema', SistemasExternosEnum))
export class ReferenciaDocExterno extends AuditoriaEntity {
  @PrimaryGeneratedColumn({ type: 'bigint', name: 'id' })
  id: string

  @Column({ name: 'id_documento', type: 'bigint', nullable: false })
  idDocumento: string

  // DATOS DEL DOCUMENTO EXTERNO
  @Column({
    name: 'id_documento_externo',
    type: 'varchar',
    length: 36,
    nullable: false,
    comment: 'Identificador único del documento externo (bigint o UUID)',
  })
  idDocumentoExterno: string

  @Column({
    name: 'fecha_documento_externo',
    type: 'timestamp without time zone',
    comment: 'fecha del cite del documento externo',
    nullable: false,
  })
  fechaDocumentoExterno: Date

  @Column({
    name: 'cite_documento_externo',
    type: 'varchar',
    nullable: false,
    comment: 'Cite del documento externo',
  })
  citeDocumentoExterno: string

  @Column({
    name: 'asunto_documento_externo',
    type: 'varchar',
    nullable: false,
    comment: 'Asunto del documento externo',
  })
  asuntoDocumentoExterno: string

  @Column({
    name: 'sistema',
    type: 'varchar',
    nullable: false,
    comment: 'Nombre del sistema externo',
  })
  sistema: SistemasExternosEnum

  @ManyToOne(() => Documento, (doc) => doc.referenciasDocExterno)
  @JoinColumn({ name: 'id_documento', referencedColumnName: 'id' })
  documento: Documento

  constructor(data?: Partial<ReferenciaDocExterno>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || EstadoReferenciaDocExterno.ACTIVO
  }
}
