import { Usuario } from '../../../../core/usuario/entity/usuario.entity'
import { UtilService } from '../../../../common/lib/util.service'
import {
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'
import dotenv from 'dotenv'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { ComisionUsuarioEstado } from '../constant'
import { Organismo } from '.'

dotenv.config()

@Check(UtilService.buildStatusCheck(ComisionUsuarioEstado))
@Entity({
  name: 'trayectoria_comision_usuarios',
  schema: process.env.DB_SCHEMA_ADMINISTRACION,
})
export class TrayectoriaComisionUsuario extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla Histórico de Comisiones',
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
    comment: 'Clave foranea que referencia la tabla de organismo',
  })
  idOrganismo: string

  @Column({
    name: 'fecha_asignacion',
    type: 'timestamp without time zone',
    comment: 'fecha de asignación del cargo',
  })
  fechaAsignacion: Date

  @Column({
    name: 'fecha_finalizacion',
    type: 'timestamp without time zone',
    comment: 'fecha de finalización del cargo',
    nullable: false,
    default: () => 'now ()',
  })
  fechaFinalizacion: Date

  @Column({
    name: 'fecha_inicio',
    type: 'timestamp without time zone',
    comment: 'fecha de inicio del cargo',
    nullable: false,
  })
  fechaInicio: Date

  @Column({
    name: 'fecha_fin',
    type: 'timestamp without time zone',
    nullable: true,
    comment: 'fecha fin del cargo',
  })
  fechaFin: Date | null

  @ManyToOne(() => Organismo, (cargo) => cargo.historicoComisionUsuario)
  @JoinColumn({ name: 'id_organismo', referencedColumnName: 'id' })
  organismo: Organismo

  @ManyToOne(() => Usuario, (usuario) => usuario.historicoComision)
  @JoinColumn({ name: 'id_usuario', referencedColumnName: 'id' })
  usuario: Usuario

  constructor(data?: Partial<TrayectoriaComisionUsuario>) {
    super(data)
  }
}
