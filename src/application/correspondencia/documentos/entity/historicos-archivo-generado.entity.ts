import dotenv from 'dotenv'
import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm'

dotenv.config()

@Entity({
  name: 'archivos_generados',
  schema: `${process.env.DB_SCHEMA_HISTORICO_DOCUMENTOS}`,
})
export class HistoricoArchivoGenerado {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla HistoricoArchivoGenerado',
  })
  id: string

  @Column({
    name: 'fecha_creacion_historico',
    type: 'timestamp without time zone',
    nullable: false,
    comment: 'Fecha de creación del registro histórico',
  })
  fechaCreacionHistorico: Date

  @Index()
  @Column({
    type: 'bigint',
    name: 'id_archivo_generado',
    nullable: false,
    comment: 'Clave primaria registro original',
  })
  idArchivoGenerado: string

  @Column({
    length: 250,
    type: 'varchar',
    nullable: true,
    name: 'nombre_fisico',
    comment: 'Nombre del archivo adjunto principal que se genero',
  })
  nombreFisico: string

  @Column({
    name: 'hash_archivo',
    type: 'text',
    nullable: true,
    default: null,
    comment: 'Hash del archivo firmado digitalmente',
  })
  hashArchivo: string | null

  @Column({
    type: 'bigint',
    name: 'id_documento',
    comment: 'Clave foránea de la tabla Documento',
  })
  idDocumento: string

  @Column('varchar', {
    name: '_transaccion',
    length: 30,
    nullable: false,
    comment: 'Tipo de operación ejecutada',
  })
  transaccion: string

  @Index()
  @Column({
    name: '_estado',
    length: 30,
    type: 'varchar',
    nullable: false,
    comment: 'Estado del registro',
  })
  estado: string

  @Column('bigint', {
    name: '_usuario_creacion',
    nullable: false,
    comment: 'Id de usuario que creó el registro',
  })
  usuarioCreacion: string

  @Column({
    name: '_fecha_creacion',
    type: 'timestamp without time zone',
    nullable: false,
    comment: 'Fecha de creación del registro',
  })
  fechaCreacion: Date

  @Column('bigint', {
    name: '_usuario_modificacion',
    nullable: true,
    comment: 'Id de usuario que realizo una modificación',
  })
  usuarioModificacion?: string | null

  @Column({
    name: '_fecha_modificacion',
    type: 'timestamp without time zone',
    nullable: true,
    comment: 'Fecha en que se realizó una modificación',
  })
  fechaModificacion?: Date | null
}
