import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm'

@Entity({
  name: 'comisiones_usuarios',
  schema: `${process.env.DB_SCHEMA_HISTORICO_ADMINISTRACION}`,
})
export class HistoricoComisionUsuario {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla HistoricoComisionUsuario',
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
    name: 'id_comision_usuario',
    nullable: false,
    comment: 'Clave primaria registro original',
  })
  idComisionUsuario: string

  @Column({
    name: 'id_usuario',
    type: 'bigint',
    nullable: false,
    comment: 'Clave foranea que referencia la tabla de usuarios',
  })
  idUsuario: string

  @Column({
    name: 'id_organismo',
    type: 'bigint',
    nullable: true,
    comment: 'Clave foranea que referencia la tabla de organismos',
  })
  idOrganismo: string

  @Column({
    name: 'fecha_asignacion',
    type: 'timestamp without time zone',
    comment: 'fecha de asignación del cargo',
    nullable: true,
  })
  fechaAsignacion: Date

  @Column({
    name: 'fecha_finalizacion',
    type: 'timestamp without time zone',
    nullable: true,
    comment: 'fecha de finalización del cargo',
  })
  fechaFinalizacion?: Date | null

  @Column({
    name: 'fecha_inicio',
    type: 'timestamp without time zone',
    comment: 'Fecha de inicio de la comisión',
    nullable: true,
  })
  fechaInicio: Date

  @Column({
    name: 'fecha_fin',
    type: 'timestamp without time zone',
    nullable: true,
    comment: 'Fecha fin de la comisión',
  })
  fechaFin: Date | null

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
