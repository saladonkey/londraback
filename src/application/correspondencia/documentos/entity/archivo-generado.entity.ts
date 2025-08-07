import dotenv from 'dotenv'
import { EstadoArchivoGenerado } from '../constant'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'
import { UtilService } from '../../../../common/lib/util.service'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { Documento } from './documento.entity'

dotenv.config()

@Check(UtilService.buildStatusCheck(EstadoArchivoGenerado))
@Entity({
  name: 'archivos_generados',
  schema: process.env.DB_SCHEMA_DOCUMENTOS,
})
export class ArchivoGenerado extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla ArchivoGenerado',
  })
  id: string

  @Column({
    length: 250,
    type: 'varchar',
    nullable: false,
    name: 'nombre_fisico',
    comment: 'Nombre del archivo adjunto principal que se genero',
    unique: true,
  })
  nombreFisico: string

  @Index()
  @Column({
    name: 'hash_archivo',
    type: 'text',
    nullable: true,
    default: null,
    comment: 'Hash del archivo firmado o aprobado por ciudadanía',
  })
  hashArchivo: string | null

  @Column({
    type: 'bigint',
    name: 'id_documento',
    comment: 'Clave foránea de la tabla Documento',
  })
  idDocumento: string

  @OneToOne(() => Documento, (documento) => documento.archivoGenerado, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'id_documento', referencedColumnName: 'id' })
  documento: Documento

  constructor(data?: Partial<ArchivoGenerado>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || EstadoArchivoGenerado.ACTIVO
  }
}
