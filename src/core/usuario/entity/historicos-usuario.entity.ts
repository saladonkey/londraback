import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm'
import dotenv from 'dotenv'

dotenv.config()

@Entity({
  name: 'usuarios',
  schema: `${process.env.DB_SCHEMA_HISTORICO_USUARIOS}`,
})
export class HistoricoUsuario {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla HistoricoUsuario',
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
    name: 'id_usuario',
    nullable: false,
    comment: 'Clave primaria registro original',
  })
  idUsuario: string

  @Column({
    length: 50,
    type: 'varchar',
    comment: 'nombre de usuario, usualmente carnet de identidad',
  })
  usuario: string

  @Column({
    length: 255,
    type: 'varchar',
    comment: 'contraseña del usuario',
  })
  contrasena: string

  @Column({
    name: 'ciudadania_digital',
    type: 'boolean',
    nullable: true,
    comment: 'índica si el usuario tiene habilitada la ciudadanía digital',
  })
  ciudadaniaDigital: boolean

  @Column({
    name: 'correo_electronico',
    type: 'varchar',
    nullable: true,
    comment: 'correo electrónico del usuario',
  })
  correoElectronico?: string | null

  @Column({
    type: 'integer',
    nullable: true,
    comment: 'número de intentos de inicio de sesión fallidos',
  })
  intentos: number

  @Column({
    name: 'codigo_desbloqueo',
    length: 100,
    nullable: true,
    type: 'varchar',
    comment: 'código de desbloqueo de la cuenta de usuario',
  })
  codigoDesbloqueo?: string | null

  @Column({
    name: 'codigo_recuperacion',
    length: 100,
    nullable: true,
    type: 'varchar',
    comment: 'código de recuperación de la cuenta de usuario',
  })
  codigoRecuperacion?: string | null

  @Column({
    name: 'codigo_transaccion',
    length: 100,
    nullable: true,
    type: 'varchar',
    comment: 'código de transacción de la cuenta de usuario',
  })
  codigoTransaccion?: string | null

  @Column({
    name: 'codigo_activacion',
    length: 100,
    nullable: true,
    type: 'varchar',
    comment: 'código de activación de la cuenta de usuario',
  })
  codigoActivacion?: string | null

  @Column({
    name: 'fecha_bloqueo',
    type: 'timestamp without time zone',
    nullable: true,
    comment: 'fecha de bloqueo de la cuenta de usuario',
  })
  fechaBloqueo?: Date | null

  @Column({
    name: 'id_persona',
    type: 'bigint',
    nullable: false,
    comment: 'clave foránea que referencia la tabla de Personas',
  })
  idPersona: string

  @Column({
    length: 255,
    name: 'justificacion_cambio_estado',
    type: 'varchar',
    default: '',
    comment: 'Detalle o razón por la cual se realizó el cambio de estado',
  })
  justificacionCambioEstado: string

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
