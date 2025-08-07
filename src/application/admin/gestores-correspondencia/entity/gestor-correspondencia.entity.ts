import { UtilService } from '../../../../common/lib/util.service'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm'
import dotenv from 'dotenv'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { Regional } from '../../regionales/entity'
import { GestorCorrespondenciaEstado } from '../constant'
import { UsuarioGestorCorrespondencia } from '../../usuarios-internos/entity'

dotenv.config()

@Check(UtilService.buildStatusCheck(GestorCorrespondenciaEstado))
@Entity({
  name: 'gestores_correspondencia',
  schema: process.env.DB_SCHEMA_ADMINISTRACION,
})
export class GestorCorrespondencia extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla Gestor de Correspondencia',
  })
  id: string

  @Column({
    length: 255,
    type: 'varchar',
    unique: true,
    comment: 'Nombre del Gestor de Correspondencia',
  })
  nombre: string

  @Column({
    name: 'id_regional',
    type: 'bigint',
    nullable: false,
    comment: 'Clave foránea de la tabla Regional',
  })
  idRegional: string

  @Column({
    name: 'gestor_salida',
    type: 'boolean',
    default: false,
    comment: 'Indica si el gestor de correspondencia es de salida',
  })
  gestorSalida: boolean

  @ManyToOne(() => Regional, (regional) => regional.gestorCorrespondencia)
  @JoinColumn({ name: 'id_regional', referencedColumnName: 'id' })
  regional: Regional

  @OneToMany(
    () => UsuarioGestorCorrespondencia,
    (usuarioGestor) => usuarioGestor.gestorCorrespondencia
  )
  listUsuariosGestorCorrespondencia: UsuarioGestorCorrespondencia[]

  constructor(data?: Partial<GestorCorrespondencia>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || GestorCorrespondenciaEstado.ACTIVO
  }
}
