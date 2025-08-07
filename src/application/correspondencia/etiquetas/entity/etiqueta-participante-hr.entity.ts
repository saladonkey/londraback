import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'
import dotenv from 'dotenv'
import { UtilService } from '../../../../common/lib/util.service'
import { EstadoEtiquetaParticipanteHR } from '../constant'
import { ParticipanteHojaRuta } from '../../hojas-ruta/entity'
import { Etiqueta } from './etiqueta.entity'

dotenv.config()

@Check(UtilService.buildStatusCheck(EstadoEtiquetaParticipanteHR))
@Entity({
  name: 'etiquetas_participante_hr',
  schema: process.env.DB_SCHEMA_HOJAS_RUTA,
})
export class EtiquetaParticipanteHR extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla EtiquetaParticipanteHR',
  })
  id: string

  @Column({
    type: 'bigint',
    name: 'id_participante_hoja_ruta',
    nullable: false,
    comment: 'Clave foránea de la tabla ParticipanteHojaRuta',
  })
  idParticipanteHR: string

  @Column({
    type: 'bigint',
    name: 'id_etiqueta',
    nullable: false,
    comment: 'Clave foranea de la tabla Etiqueta',
  })
  idEtiqueta: string

  @ManyToOne(
    () => ParticipanteHojaRuta,
    (partHR) => partHR.etiquetaParticipanteHRList
  )
  @JoinColumn({ name: 'id_participante_hoja_ruta', referencedColumnName: 'id' })
  participanteHR: ParticipanteHojaRuta

  @ManyToOne(() => Etiqueta, (etiqueta) => etiqueta.etiquetaParticipanteHRList)
  @JoinColumn({ name: 'id_etiqueta', referencedColumnName: 'id' })
  etiqueta: Etiqueta

  constructor(data?: Partial<EtiquetaParticipanteHR>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = EstadoEtiquetaParticipanteHR.ACTIVO
  }
}
