import dotenv from 'dotenv'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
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
import { Derivacion } from '../../derivaciones/entity'
import { HojaRuta } from './hoja-ruta.entity'
import { EstadoAgrupacionHojaRuta } from '../constant'

dotenv.config()

@Check(UtilService.buildStatusCheck(EstadoAgrupacionHojaRuta))
@Entity({
  name: 'agrupaciones_hojas_ruta',
  schema: process.env.DB_SCHEMA_HOJAS_RUTA,
})
export class AgrupacionHojaRuta extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla AgrupacionHojaRuta',
  })
  id: string

  @Column({
    type: 'bigint',
    name: 'id_derivacion',
    comment:
      'Clave foránea de la tabla Derivación para identificar en que punto de las derivaciones fue agrupada una hoja de ruta',
  })
  idDerivacion: string

  @Column({
    type: 'bigint',
    name: 'id_hoja_ruta',
    comment:
      'Clave foránea de la tabla HojaRuta para identificar la hoja de ruta principal (la que sigue en el flujo)',
  })
  idHojaRuta: string

  @Column({
    type: 'bigint',
    name: 'id_hoja_ruta_finalizada',
    comment:
      'Clave foránea de la tabla HojaRuta para identificar la hoja de ruta agrupada (finalizada)',
  })
  idHojaRutaFinalizada: string

  @ManyToOne(() => Derivacion, (deriv) => deriv.agrupacionHRList)
  @JoinColumn({ name: 'id_derivacion', referencedColumnName: 'id' })
  derivacion: Derivacion

  @ManyToOne(() => HojaRuta, (hojaRuta) => hojaRuta.agrupacionHRList)
  @JoinColumn({ name: 'id_hoja_ruta', referencedColumnName: 'id' })
  hojaRuta: HojaRuta

  @ManyToOne(() => HojaRuta, (hojaRuta) => hojaRuta.agrupacionHRFinalizadaList)
  @JoinColumn({ name: 'id_hoja_ruta_finalizada', referencedColumnName: 'id' })
  hojaRutaFinalizada: HojaRuta

  constructor(data?: Partial<AgrupacionHojaRuta>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || EstadoAgrupacionHojaRuta.ACTIVO
  }
}
