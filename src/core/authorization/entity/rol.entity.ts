import { UtilService } from '../../../common/lib/util.service'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm'
import { UsuarioRol } from './usuario-rol.entity'
import dotenv from 'dotenv'
import { AuditoriaEntity } from '../../../common/entity/auditoria.entity'
import { Status } from '../../../common/constants'
import { Etiqueta } from '../../../application/correspondencia/etiquetas/entity'

dotenv.config()

export const RolEstado = {
  ACTIVE: Status.ACTIVE,
  INACTIVE: Status.INACTIVE,
}

@Check('CHK__estado', UtilService.buildStatusCheck(RolEstado))
@Unique('UQ_rol', ['rol'])
@Entity({
  name: 'roles',
  schema: process.env.DB_SCHEMA_USUARIOS,
  comment: 'Contiene los roles con los que se puede interactuar con el sistema',
})
export class Rol extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla Rol',
    primaryKeyConstraintName: 'PK_id_rol',
  })
  id: string

  @Column({
    length: 50,
    type: 'varchar',
    comment: 'Rol definido',
  })
  rol: string

  @Column({ length: 100, type: 'varchar', comment: 'Nombre de rol' })
  nombre: string

  @Column({
    length: 100,
    nullable: true,
    type: 'varchar',
    name: 'bandeja_principal',
    comment: 'Bandeja principal del rol al iniciar sesión',
  })
  bandejaPrincipal: string | null

  @OneToMany(() => UsuarioRol, (usuarioRol) => usuarioRol.rol)
  usuarioRol: UsuarioRol[]

  @OneToMany(() => Etiqueta, (etiqueta) => etiqueta.rol)
  etiquetaList: Etiqueta[]

  constructor(data?: Partial<Rol>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || RolEstado.ACTIVE
  }
}
