import { UtilService } from '../../../../common/lib/util.service'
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
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { EstadoDatoDocumento } from '../constant'
import dotenv from 'dotenv'
import { Documento } from './documento.entity'
import { DatoJSON } from '../../../admin/plantillas/constant'
dotenv.config()

@Unique(['idDocumento', 'clave'])
@Check(UtilService.buildStatusCheck(EstadoDatoDocumento))
@Entity({
  name: 'datos_documentos',
  schema: process.env.DB_SCHEMA_DOCUMENTOS,
})
export class DatoDocumento extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla ContenidoDocumento',
  })
  id: string

  @Column({
    type: 'varchar',
    length: 150,
    nullable: false,
    comment: 'componente.etiqueta + componentePlantilla.posicion',
  })
  clave: string

  @Column({
    type: 'jsonb',
    nullable: false,
    comment: 'Valor del componente',
  })
  valor: DatoJSON

  @Column({
    name: 'id_documento',
    type: 'bigint',
    nullable: false,
    comment: 'Clave foranea que referencia la tabla Documento',
  })
  idDocumento: string

  @ManyToOne(() => Documento, (documento) => documento.datos, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'id_documento', referencedColumnName: 'id' })
  documento: Documento

  constructor(data?: Partial<DatoDocumento>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || EstadoDatoDocumento.ACTIVO
  }
}
