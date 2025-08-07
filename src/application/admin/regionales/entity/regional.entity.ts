import { UtilService } from '../../../../common/lib/util.service'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm'
import dotenv from 'dotenv'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { RegionalEstado } from '../constant'
import { OrganismoRegional } from '../../organismos/entity'
import { Ventanilla } from '../../ventanillas/entity'
import { GestorCorrespondencia } from '../../gestores-correspondencia/entity'

dotenv.config()
@Check(UtilService.buildStatusCheck(RegionalEstado))
@Entity({
  name: 'regionales',
  schema: process.env.DB_SCHEMA_ADMINISTRACION,
})
export class Regional extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla Regional',
  })
  id: string

  @Column({
    length: 150,
    type: 'varchar',
    unique: true,
    comment: 'Nombre de la regional',
  })
  nombre: string

  @Column({
    length: 20,
    type: 'varchar',
    unique: true,
    comment: 'Sigla de la regional',
  })
  sigla: string

  @Column({
    length: 15,
    type: 'varchar',
    comment: 'Color de regional',
  })
  color: string

  @OneToMany(
    () => GestorCorrespondencia,
    (gestorCorrespondencia) => gestorCorrespondencia.regional,
    { cascade: true }
  )
  gestorCorrespondencia: GestorCorrespondencia[]

  @OneToMany(
    () => OrganismoRegional,
    (organismoRegional) => organismoRegional.regional
  )
  organismoRegionalList: OrganismoRegional[]

  @OneToMany(() => Ventanilla, (ventanilla) => ventanilla.regional)
  ventanillaList: Ventanilla[]

  constructor(data?: Partial<Regional>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || RegionalEstado.ACTIVO
  }
}
