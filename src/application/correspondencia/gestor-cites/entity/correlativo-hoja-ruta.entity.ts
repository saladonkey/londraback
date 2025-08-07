import dotenv from 'dotenv'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { UtilService } from '../../../../common/lib/util.service'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm'
import { EstadoCorrelativoHojaRuta, OrigenCite } from '../constant'

dotenv.config()

@Check(UtilService.buildStatusCheck(EstadoCorrelativoHojaRuta))
@Entity({
  name: 'correlativo_hoja_ruta',
  schema: process.env.DB_SCHEMA_HOJAS_RUTA,
})
@Unique(['gestion', 'origen', 'siglaRegional', 'correlativo'])
export class CorrelativoHojaRuta extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla CorrelativoHojaRuta',
  })
  id: string

  @Column({
    type: 'integer',
    name: 'gestion',
    nullable: false,
    comment: 'Gestión en la que se genero el correlativo de la hoja de ruta',
  })
  gestion: number

  @Column({
    type: 'varchar',
    name: 'origen',
    nullable: false,
    comment: `Origen de la hoja de ruta (${OrigenCite.toString()})`,
  })
  origen: OrigenCite

  @Column({
    type: 'varchar',
    name: 'sigla_regional',
    nullable: true,
    comment: 'Sigla de la regional',
  })
  siglaRegional: string

  @Column({
    type: 'integer',
    name: 'correlativo',
    nullable: false,
    comment: 'Correlativo de la hoja de ruta',
  })
  correlativo: number

  constructor(data?: Partial<CorrelativoHojaRuta>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || EstadoCorrelativoHojaRuta.ACTIVO
  }
}
