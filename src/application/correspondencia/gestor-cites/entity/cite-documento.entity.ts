import dotenv from 'dotenv'
import { EstadoCiteDocumento } from '../constant'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { UtilService } from '../../../../common/lib/util.service'
import { Documento } from '../../documentos/entity'

dotenv.config()

@Check(UtilService.buildStatusCheck(EstadoCiteDocumento))
@Entity({
  name: 'cites_documentos',
  schema: process.env.DB_SCHEMA_DOCUMENTOS,
})
export class CiteDocumento extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla CiteDocumento',
  })
  id: string

  @Column({
    type: 'varchar',
    nullable: false,
    unique: true,
    comment: 'Cite generado',
  })
  cite: string

  constructor(data?: Partial<CiteDocumento>) {
    super(data)
  }

  @OneToOne(() => Documento, (documento) => documento.cite)
  documento: Documento

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || EstadoCiteDocumento.ACTIVO
  }
}
