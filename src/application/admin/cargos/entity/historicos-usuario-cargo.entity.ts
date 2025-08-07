import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm'
import dotenv from 'dotenv'
import { ParamTipoAsignacionCargo } from '../../../../common/constants/parametro.enum'

dotenv.config()

@Entity({
  name: 'usuarios_cargo',
  schema: `${process.env.DB_SCHEMA_HISTORICO_ADMINISTRACION}`,
})
export class HistoricoUsuarioCargo {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla HistoricoUsuarioCargo',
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
    name: 'id_usuario_cargo',
    nullable: false,
    comment: 'Clave primaria registro original',
  })
  idUsuarioCargo: string

  @Column({
    name: 'id_usuario',
    type: 'bigint',
    nullable: false,
    comment: 'Clave foranea que referencia la tabla de usuarios',
  })
  idUsuario: string

  @Column({
    name: 'id_cargo',
    type: 'bigint',
    nullable: false,
    comment: 'Clave foranea que referencia la tabla de cargos',
  })
  idCargo: string

  @Column({
    name: 'param_tipo_asignacion',
    length: 50,
    type: 'varchar',
    nullable: true,
    comment: `Tipo de asignación (${ParamTipoAsignacionCargo.toString()})`,
  })
  tipoAsignacion: ParamTipoAsignacionCargo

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
    comment: 'fecha de inicio del cargo',
    nullable: true,
  })
  fechaInicio: Date

  @Column({
    name: 'fecha_fin',
    type: 'timestamp without time zone',
    nullable: true,
    comment: 'fecha fin del cargo',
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
