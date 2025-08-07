import { Usuario } from '../../../../core/usuario/entity/usuario.entity'
import { UtilService } from '../../../../common/lib/util.service'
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
import dotenv from 'dotenv'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { UsuarioCargoEstado } from '../constant'
import { Cargo } from '.'
import { ParamTipoAsignacionCargo } from '../../../../common/constants/parametro.enum'
import { Parametro } from '../../../parametricas/entity'
import { Documento } from '../../../correspondencia/documentos/entity'

dotenv.config()

@Check('CHK__estado', UtilService.buildStatusCheck(UsuarioCargoEstado))
// PARA ASEGURAR QUE CADA USUARIO SOLO PUEDA TENER UN CARGO ACTIVO, AUSENTE O PENDIENTE DE ACTIVACIÓN SEGÚN EL TIPO (titular o interino)
@Index(
  'IDX__estado_id_usuario_param_tipo_asignacion',
  ['estado', 'idUsuario', 'tipoAsignacion'],
  { unique: true, where: "_estado IN ('ACTIVO', 'PENDIENTE', 'AUSENTE')" }
)
@Entity({
  name: 'usuarios_cargo',
  schema: process.env.DB_SCHEMA_ADMINISTRACION,
})
export class UsuarioCargo extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla UsuarioCargo',
    primaryKeyConstraintName: 'PK_id',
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
    'CHK_param_tipo_asignacion',
    UtilService.buildCheck('param_tipo_asignacion', ParamTipoAsignacionCargo)
  )
  tipoAsignacion: ParamTipoAsignacionCargo

  @Column({
    name: 'id_doc_interino',
    type: 'bigint',
    comment: `Id del documento de designación de interinato`,
    nullable: true,
  })
  idDocInterino: string | null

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
    comment: 'fecha de inicio del cargo',
  })
  fechaInicio: Date

  @Column({
    name: 'fecha_fin',
    type: 'timestamp without time zone',
    nullable: true,
    comment: 'fecha fin del cargo',
  })
  fechaFin?: Date | null

  @ManyToOne(() => Documento, (documento) => documento.usuarioCargo)
  @JoinColumn({
    name: 'id_doc_interino',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_id_doc_interino',
  })
  docInterino: Documento | null

  @ManyToOne(() => Cargo, (cargo) => cargo.usuarioCargo)
  @JoinColumn({
    name: 'id_cargo',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_id_cargo',
  })
  cargo: Cargo

  @ManyToOne(() => Usuario, (usuario) => usuario.usuarioCargo)
  @JoinColumn({
    name: 'id_usuario',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_id_usuario',
  })
  usuario: Usuario

  @ManyToOne(() => Parametro, (param) => param.usuarioCargoList)
  @JoinColumn({
    name: 'param_tipo_asignacion',
    referencedColumnName: 'codigo',
    foreignKeyConstraintName: 'FK_param_tipo_asignacion',
  })
  paramTipoAsignacion: Parametro

  constructor(data?: Partial<UsuarioCargo>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || UsuarioCargoEstado.ACTIVO
  }
}
