import { UtilService } from '../../../../common/lib/util.service'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'
import dotenv from 'dotenv'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { OrganismoRegionalEstado } from '../constant'
import { Organismo } from './organismo.entity'
import { Regional } from '../../regionales/entity'

dotenv.config()

@Check(UtilService.buildStatusCheck(OrganismoRegionalEstado))
@Entity({
  name: 'organismos_regionales',
  schema: process.env.DB_SCHEMA_ADMINISTRACION,
})
export class OrganismoRegional extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla OrganismoRegional',
  })
  id: string

  @Column({
    name: 'id_organismo',
    type: 'bigint',
    nullable: false,
    unique: true,
    comment: 'Clave foranea que referencia la tabla de organismos',
  })
  idOrganismo: string

  @Column({
    name: 'id_regional',
    type: 'bigint',
    nullable: false,
    comment: 'Clave foranea que referencia la tabla de regionales',
  })
  idRegional: string

  @OneToOne(() => Organismo, (organismo) => organismo.organismoRegional)
  @JoinColumn({ name: 'id_organismo', referencedColumnName: 'id' })
  organismo: Organismo

  @ManyToOne(() => Regional, (regional) => regional.organismoRegionalList)
  @JoinColumn({ name: 'id_regional', referencedColumnName: 'id' })
  regional: Regional

  constructor(data?: Partial<OrganismoRegional>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || OrganismoRegionalEstado.ACTIVO
  }
}
