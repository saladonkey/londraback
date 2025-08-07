import dotenv from 'dotenv'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { UtilService } from '../../../../common/lib/util.service'
import { Entidad } from '../../entidades/entity'
import { Persona } from '../../../../core/usuario/entity/persona.entity'
import { CiudadanoEntidadEstado } from '../constants'
dotenv.config()

@Check('CHK__estado', UtilService.buildStatusCheck(CiudadanoEntidadEstado))
// @Unique('UQ_nro_documento', ['nroDocumento']) - TODO agregar la migración para remover esta restricción
@Entity({
  name: 'ciudadano_entidad',
  schema: process.env.DB_SCHEMA_ADMINISTRACION,
  comment: 'Contiene la asignación persona entidad',
})
export class CiudadanoEntidad extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla CiudadanoEntidad',
    primaryKeyConstraintName: 'PK_id_ciudadano_entidad',
  })
  id: string

  @Column({
    name: 'id_entidad',
    type: 'bigint',
    nullable: false,
    comment: 'Código de la entidad',
  })
  idEntidad: string

  @Column({
    name: 'nro_documento',
    length: 50,
    type: 'varchar',
    comment: 'Número de documento de la persona',
  })
  nroDocumento: string

  @ManyToOne(() => Entidad, (entidad) => entidad.entidadUsuario)
  @JoinColumn({
    name: 'id_entidad',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_id_entidad',
  })
  entidad: Entidad

  @ManyToOne(() => Persona, (persona) => persona.ciudadanoEntidadList)
  @JoinColumn({
    name: 'nro_documento',
    referencedColumnName: 'nroDocumento',
    foreignKeyConstraintName: 'FK_nro_documento',
  })
  persona: Persona

  constructor(data?: Partial<CiudadanoEntidad>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || CiudadanoEntidadEstado.ACTIVO
  }
}
