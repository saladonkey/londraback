import dotenv from 'dotenv'
import { UtilService } from '../../../../common/lib/util.service'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'
import { EstadoReferenciaHojaRuta } from '../constant'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { HojaRuta } from './hoja-ruta.entity'

dotenv.config()

@Check(UtilService.buildStatusCheck(EstadoReferenciaHojaRuta))
@Entity({
  name: 'referencia_hoja_ruta',
  schema: process.env.DB_SCHEMA_HOJAS_RUTA,
})
export class ReferenciaHojaRuta extends AuditoriaEntity {
  @PrimaryGeneratedColumn({ type: 'bigint', name: 'id' })
  id: string

  @Column({ name: 'id_hoja_ruta', type: 'bigint', nullable: false })
  idHojaRuta: string

  @Column({ name: 'id_hoja_ruta_referencia', type: 'bigint', nullable: false })
  idHojaRutaReferencia: string

  @ManyToOne(() => HojaRuta, (hojaRuta) => hojaRuta.referencias)
  @JoinColumn({ name: 'id_hoja_ruta', referencedColumnName: 'id' })
  hojaRuta: HojaRuta

  @ManyToOne(() => HojaRuta, (hojaRuta) => hojaRuta.referenciadoHojaRutaList)
  @JoinColumn({ name: 'id_hoja_ruta_referencia', referencedColumnName: 'id' })
  hojaRutaReferencia: HojaRuta

  constructor(data?: Partial<ReferenciaHojaRuta>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || EstadoReferenciaHojaRuta.ACTIVO
  }
}
