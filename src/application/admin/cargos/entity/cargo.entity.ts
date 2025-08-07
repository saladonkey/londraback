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
  Unique,
} from 'typeorm'
import dotenv from 'dotenv'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { CargoEstado } from '../constant'
import { TrayectoriaUsuarioCargo, UsuarioCargo } from '.'
import { UsuarioSecretario } from '../../usuarios-internos/entity'
import { ViewUsuarioCargo } from './view-usuario-cargo.entity'
import { Organismo } from '../../organismos/entity'
import { ParticipanteDoc } from '../../../correspondencia/documentos/entity'
import {
  ParamModalidadCargo,
  ParamTipoCargo,
} from '../../../../common/constants/parametro.enum'
import { Parametro } from '../../../parametricas/entity'
import { HojaRuta } from '../../../correspondencia/hojas-ruta/entity'

dotenv.config()

@Check('CHK__estado', UtilService.buildStatusCheck(CargoEstado))
@Unique('UQ_param_modalidad_cargo_numero_asignacion', [
  'modalidad',
  'numeroAsignacion',
  // 'idRegional', // TODO - analizar si es posible crear el mismo cargo (modalidad y número de asignación) para diferentes regionales
])
@Entity({
  name: 'cargos',
  schema: process.env.DB_SCHEMA_ADMINISTRACION,
  comment: 'Contiene el registro de todos los cargos de un funcionario',
})
export class Cargo extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla Cargo',
    primaryKeyConstraintName: 'PK_id_cargo',
  })
  id: string

  @Column({
    length: 100,
    type: 'varchar',
    comment: 'Nombre del cargo',
  })
  nombre: string

  @Column({
    type: 'bigint',
    name: 'numero_asignacion',
    comment: 'numero de item o correlativo',
  })
  @Check(`"numero_asignacion" > 0`)
  numeroAsignacion: string

  @Column({
    name: 'param_tipo_cargo',
    length: 50,
    type: 'varchar',
    comment: `Tipo de cargo (nivel jerárquico: ${ParamTipoCargo.toString()})`,
  })
  @Check(UtilService.buildCheck('param_tipo_cargo', ParamTipoCargo))
  tipo: ParamTipoCargo

  @Column({
    name: 'param_modalidad_cargo',
    length: 100,
    type: 'varchar',
    comment: 'Tipo de modalidad de cargo',
  })
  @Check(UtilService.buildCheck('param_modalidad_cargo', ParamModalidadCargo))
  modalidad: ParamModalidadCargo

  @Column({
    name: 'id_organismo',
    type: 'bigint',
    nullable: false,
    comment: 'Clave foranea que referencia la tabla de organismos',
  })
  idOrganismo: string

  // TODO - agregar esta nueva columna y luego aplicar
  // unique(nroAsignacion, modalidad, idRegional)
  // @Column({
  //   name: 'id_regional',
  //   type: 'bigint',
  //   nullable: false,
  //   comment: 'Clave foranea que referencia la tabla de regionales',
  // })
  // idRegional: string

  @OneToMany(() => UsuarioCargo, (usuarioCargo) => usuarioCargo.cargo)
  usuarioCargo: UsuarioCargo[]

  @OneToMany(
    () => ViewUsuarioCargo,
    (viewUsuarioCargo) => viewUsuarioCargo.cargo
  )
  viewUsuarioCargo: ViewUsuarioCargo[]

  @OneToMany(
    () => TrayectoriaUsuarioCargo,
    (usuarioCargo) => usuarioCargo.cargo
  )
  historicoUsuarioCargo: TrayectoriaUsuarioCargo[]

  @ManyToOne(() => Organismo, (organismo) => organismo.cargos)
  @JoinColumn({
    name: 'id_organismo',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_id_organismo',
  })
  organismo: Organismo

  @OneToMany(
    () => UsuarioSecretario,
    (usuarioSecretario) => usuarioSecretario.cargoSecretario
  )
  listCargoSecretario: UsuarioSecretario[]

  @OneToMany(() => ParticipanteDoc, (participante) => participante.documento)
  participanteDocList: ParticipanteDoc[]

  @ManyToOne(() => Parametro, (param) => param.cargoList)
  @JoinColumn({
    name: 'param_tipo_cargo',
    referencedColumnName: 'codigo',
    foreignKeyConstraintName: 'FK_param_tipo_cargo',
  })
  paramTipoCargo: Parametro

  @OneToMany(() => HojaRuta, (hojaRuta) => hojaRuta.cargoCierre)
  hojaRutaCierre: HojaRuta[]

  @OneToMany(() => HojaRuta, (hojaRuta) => hojaRuta.cargoReapertura)
  hojaRutaReapertura: HojaRuta[]

  constructor(data?: Partial<Cargo>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || CargoEstado.ACTIVO
  }
}
