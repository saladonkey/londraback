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
import { TrayectoriaUsuarioCargoEstado } from '../constant'
import { Cargo } from '.'
import { ParamTipoAsignacionCargo } from '../../../../common/constants/parametro.enum'
import { Parametro } from '../../../parametricas/entity'

dotenv.config()

@Check(UtilService.buildStatusCheck(TrayectoriaUsuarioCargoEstado))
@Entity({
  name: 'trayectoria_usuarios_cargo',
  schema: process.env.DB_SCHEMA_ADMINISTRACION,
  comment:
    'Contiene todos los cargos que tuvo un determinado usuario (asignaciones de cargo finalizadas)',
})
export class TrayectoriaUsuarioCargo extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla Trayectoria Usuario Cargo',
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
    default: ParamTipoAsignacionCargo.TITULAR,
    comment: `Tipo de asignación (${ParamTipoAsignacionCargo.toString()})`,
  })
  @Check(
    UtilService.buildCheck('param_tipo_asignacion', ParamTipoAsignacionCargo)
  )
  tipoAsignacion: ParamTipoAsignacionCargo

  @Column({
    name: 'fecha_inicio',
    type: 'timestamp without time zone',
    comment: 'fecha de inicio del cargo',
  })
  fechaInicio: Date

  @Column({
    name: 'fecha_fin',
    type: 'timestamp without time zone',
    nullable: true,
    default: () => 'now ()',
    comment: 'fecha fin del cargo',
  })
  fechaFin: Date | null

  @ManyToOne(() => Cargo, (cargo) => cargo.historicoUsuarioCargo)
  @JoinColumn({ name: 'id_cargo', referencedColumnName: 'id' })
  cargo: Cargo

  @ManyToOne(() => Usuario, (usuario) => usuario.historicoUsuarioCargo)
  @JoinColumn({ name: 'id_usuario', referencedColumnName: 'id' })
  usuario: Usuario

  @ManyToOne(() => Parametro, (param) => param.historicoUsuarioCargoList)
  @JoinColumn({ name: 'param_tipo_asignacion', referencedColumnName: 'codigo' })
  paramTipoAsignacion: Parametro

  constructor(data?: Partial<TrayectoriaUsuarioCargo>) {
    super(data)
  }
}
