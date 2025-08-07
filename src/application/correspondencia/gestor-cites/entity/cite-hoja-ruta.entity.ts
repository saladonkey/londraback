import dotenv from 'dotenv'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { UtilService } from '../../../../common/lib/util.service'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'
import { HojaRuta } from '../../hojas-ruta/entity'
import { EstadoCiteHojaRuta } from '../constant'

dotenv.config()

@Check(UtilService.buildStatusCheck(EstadoCiteHojaRuta))
@Entity({
  name: 'cite_hoja_ruta',
  schema: process.env.DB_SCHEMA_HOJAS_RUTA,
})
export class CiteHojaRuta extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla CiteHojaRuta',
  })
  id: string

  @Column({
    type: 'varchar',
    name: 'cite',
    nullable: false,
    unique: true,
    comment: 'Cite de la hoja de ruta',
  })
  cite: string

  @Column({
    type: 'boolean',
    name: 'copia',
    nullable: false,
    default: false,
    comment: 'Indica si el cite generado es a partir de una copia',
  })
  copia: boolean

  @OneToOne(() => HojaRuta, (hojaRuta) => hojaRuta.cite)
  hojaRuta: HojaRuta

  constructor(data?: Partial<CiteHojaRuta>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || EstadoCiteHojaRuta.ACTIVO
  }
}
