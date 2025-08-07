import dotenv from 'dotenv'
import { EstadoArchivoAdjunto } from '../constant'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm'
import { UtilService } from '../../../../common/lib/util.service'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { FirmaAprobArchivoAdjunto } from '../../aprobaciones-firmas/entity'
import { Documento } from './documento.entity'

dotenv.config()

@Check(UtilService.buildStatusCheck(EstadoArchivoAdjunto))
@Entity({
  name: 'archivos_adjuntos',
  schema: process.env.DB_SCHEMA_DOCUMENTOS,
})
export class ArchivoAdjunto extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla ArchivoAdjunto',
  })
  id: string

  @Column({
    length: 250,
    type: 'varchar',
    nullable: false,
    name: 'nombre_fisico',
    comment: 'Nombre del archivo adjunto que se genero',
  })
  nombreFisico: string

  @Column({
    length: 250,
    type: 'varchar',
    nullable: false,
    name: 'nombre_original',
    comment: 'Nombre del archivo tal como se subió originalmente',
  })
  nombreOriginal: string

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
    name: 'tamanio_archivo',
    comment: 'Tamaño del archivo en bytes',
  })
  tamanioArchivo: number

  @Column({
    type: 'bigint',
    name: 'id_documento',
    comment: 'Clave foránea de la tabla Documento',
  })
  idDocumento: string

  @ManyToOne(() => Documento, (documento) => documento.archivoAdjuntoList)
  @JoinColumn({ name: 'id_documento', referencedColumnName: 'id' })
  documento: Documento

  @OneToMany(() => FirmaAprobArchivoAdjunto, (firma) => firma.archivoAdjunto)
  firmaAprobList: FirmaAprobArchivoAdjunto[]

  constructor(data?: Partial<ArchivoAdjunto>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || EstadoArchivoAdjunto.ACTIVO
  }
}
