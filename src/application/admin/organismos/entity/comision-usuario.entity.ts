import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'
import { UtilService } from '../../../../common/lib/util.service'
import { ComisionUsuarioEstado } from '../constant'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { Organismo } from '.'
import { Usuario } from '../../../../core/usuario/entity/usuario.entity'

@Check(UtilService.buildStatusCheck(ComisionUsuarioEstado))
@Entity({
  name: 'comisiones_usuarios',
  schema: process.env.DB_SCHEMA_ADMINISTRACION,
})
// PARA ASEGURAR QUE CADA USUARIO SOLO PUEDA TENER UNA COMISIÓN ACTIVA O PENDIENTE DE ACTIVACIÓN
@Index('IDX__estado_id_usuario', ['estado', 'idUsuario'], {
  unique: true,
  where: "_estado IN ('ACTIVO', 'PENDIENTE')",
})
export class ComisionUsuario extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla Comisión Usuario',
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
    name: 'id_organismo',
    type: 'bigint',
    nullable: false,
    comment: 'Clave foranea que referencia la tabla de organismos',
  })
  idOrganismo: string

  @Column({
    name: 'fecha_asignacion',
    type: 'timestamp without time zone',
    comment: 'fecha de asignación del cargo',
    default: () => 'now ()',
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
  })
  fechaInicio: Date

  @Column({
    name: 'fecha_fin',
    type: 'timestamp without time zone',
    nullable: true,
    comment: 'Fecha fin de la comisión',
  })
  fechaFin: Date | null

  @ManyToOne(() => Organismo, (organismo) => organismo.comisiones)
  @JoinColumn({ name: 'id_organismo', referencedColumnName: 'id' })
  organismo: Organismo

  @ManyToOne(() => Usuario, (usuario) => usuario.usuarioComision)
  @JoinColumn({ name: 'id_usuario', referencedColumnName: 'id' })
  usuario: Usuario

  constructor(data?: Partial<ComisionUsuario>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || ComisionUsuarioEstado.ACTIVO
  }
}
