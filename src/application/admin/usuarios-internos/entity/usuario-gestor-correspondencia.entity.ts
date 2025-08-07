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
import dotenv from 'dotenv'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { UsuarioGestorCorrespondenciaEstado } from '../constant'
import { Usuario } from '../../../../core/usuario/entity/usuario.entity'
import { GestorCorrespondencia } from '../../gestores-correspondencia/entity'

dotenv.config()

@Check(UtilService.buildStatusCheck(UsuarioGestorCorrespondenciaEstado))
@Entity({
  name: 'usuarios_gestor_correspondencia',
  schema: process.env.DB_SCHEMA_ADMINISTRACION,
})
@Unique(['idUsuario', 'idGestorCorrespondencia'])
export class UsuarioGestorCorrespondencia extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla UsuarioGestorCorrespondencia',
  })
  id: string

  @Column({
    name: 'id_usuario',
    type: 'bigint',
    nullable: false,
    comment: 'Clave foranea que referencia la tabla de usuarios',
  })
  idUsuario: string

  @Column({
    name: 'id_gestor_correspondencia',
    type: 'bigint',
    nullable: false,
    comment:
      'Clave foranea que referencia la tabla de gestores de correspondencia',
  })
  idGestorCorrespondencia: string

  @ManyToOne(() => Usuario, (usuario) => usuario.usuarioGestorList)
  @JoinColumn({ name: 'id_usuario', referencedColumnName: 'id' })
  usuario: Usuario

  @ManyToOne(
    () => GestorCorrespondencia,
    (gestorCorrespondencia) =>
      gestorCorrespondencia.listUsuariosGestorCorrespondencia
  )
  @JoinColumn({ name: 'id_gestor_correspondencia', referencedColumnName: 'id' })
  gestorCorrespondencia: GestorCorrespondencia

  constructor(data?: Partial<UsuarioGestorCorrespondencia>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || UsuarioGestorCorrespondenciaEstado.ACTIVO
  }
}
