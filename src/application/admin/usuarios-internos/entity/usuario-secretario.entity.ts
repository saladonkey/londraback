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
import { PermisosUsuarioSecretario, UsuarioSecretarioEstado } from '../constant'
import { UtilService } from '../../../../common/lib/util.service'
import { Usuario } from '../../../../core/usuario/entity/usuario.entity'
import { Cargo } from '../../cargos/entity'

@Check(UtilService.buildStatusCheck(UsuarioSecretarioEstado))
@Entity({
  name: 'usuarios_secretario',
  schema: process.env.DB_SCHEMA_ADMINISTRACION,
})
@Unique(['idUsuario', 'idCargoAsignado'])
export class UsuarioSecretario extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    comment: 'Clave primaria de la tabla UsuarioSecretario',
    type: 'bigint',
    name: 'id',
  })
  id: string

  @Column({
    name: 'id_usuario',
    type: 'bigint',
    nullable: false,
    comment:
      'Clave foranea que referencia la tabla de usuarios de la persona que sera secretario',
  })
  idUsuario: string

  @Column({
    name: 'id_cargo_asignado',
    type: 'bigint',
    nullable: false,
    comment: 'Clave foranea que referencia la tabla de cargos',
  })
  idCargoAsignado: string

  @Column({
    name: 'permisos',
    type: 'jsonb',
    nullable: false,
    comment: 'Permisos que se asigna al rol secretario',
  })
  permisos: PermisosUsuarioSecretario

  @ManyToOne(() => Usuario, (usuario) => usuario.usuarioCargo)
  @JoinColumn({ name: 'id_usuario', referencedColumnName: 'id' })
  usuario: Usuario

  @ManyToOne(() => Cargo, (cargo) => cargo.listCargoSecretario)
  @JoinColumn({ name: 'id_cargo_asignado', referencedColumnName: 'id' })
  cargoSecretario: Cargo

  constructor(data?: Partial<UsuarioSecretario>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || UsuarioSecretarioEstado.ACTIVO
  }
}
