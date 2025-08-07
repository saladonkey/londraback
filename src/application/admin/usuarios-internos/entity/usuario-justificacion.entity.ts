import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { UsuarioJustificacionEstado } from '../constant'
import { UtilService } from '../../../../common/lib/util.service'
import { Usuario } from '../../../../core/usuario/entity/usuario.entity'

@Check('CHK__estado', UtilService.buildStatusCheck(UsuarioJustificacionEstado))
@Entity({
  name: 'usuarios_justificacion',
  schema: process.env.DB_SCHEMA_ADMINISTRACION,
  comment:
    'Contiene todos los cambios de estado de la tabla usuario con sus respectivas justificaciones',
})
export class UsuarioJustificacion extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    comment: 'Clave primaria de la tabla usuarios_justificacion',
    type: 'bigint',
    name: 'id',
    primaryKeyConstraintName: 'PK_id_usuario_justificacion',
  })
  id: string

  @Column({
    name: 'id_usuario',
    type: 'bigint',
    nullable: false,
    comment: 'Clave foranea que referencia la tabla usuarios',
  })
  idUsuario: string

  @Column({
    length: 50,
    type: 'varchar',
    comment: 'Valor del campo estado antes del cambio',
  })
  valorAnterior: string

  @Column({
    length: 50,
    type: 'varchar',
    comment: 'Valor del campo estado después del cambio',
  })
  valorNuevo: string

  @Column({
    length: 255,
    type: 'varchar',
    comment: 'Detalle o razón por la cual se realizó el cambio de estado',
  })
  justificacion: string

  @ManyToOne(() => Usuario, (usuario) => usuario.usuarioJustificacionList)
  @JoinColumn({
    name: 'id_usuario',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_id_usuario',
  })
  usuario: Usuario

  constructor(data?: Partial<UsuarioJustificacion>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || UsuarioJustificacionEstado.ACTIVO
  }
}
