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
import { UsuarioVentanillaEstado } from '../constant'
import { Usuario } from '../../../../core/usuario/entity/usuario.entity'
import { Ventanilla } from '../../ventanillas/entity'

dotenv.config()

@Check(UtilService.buildStatusCheck(UsuarioVentanillaEstado))
@Entity({
  name: 'usuarios_ventanilla',
  schema: process.env.DB_SCHEMA_ADMINISTRACION,
})
@Unique(['idUsuario', 'idVentanilla'])
export class UsuarioVentanilla extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla UsuarioVentanilla',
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
    name: 'id_ventanilla',
    type: 'bigint',
    nullable: false,
    comment: 'Clave foranea que referencia la tabla de ventanillas',
  })
  idVentanilla: string

  @ManyToOne(() => Usuario, (usuario) => usuario.usuarioVentanillaList)
  @JoinColumn({ name: 'id_usuario', referencedColumnName: 'id' })
  usuario: Usuario

  @ManyToOne(() => Ventanilla, (ventanilla) => ventanilla.usuariosVentanilla)
  @JoinColumn({ name: 'id_ventanilla', referencedColumnName: 'id' })
  ventanilla: Ventanilla

  constructor(data?: Partial<UsuarioVentanilla>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || UsuarioVentanillaEstado.ACTIVO
  }
}
