import dotenv from 'dotenv'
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
import { UtilService } from '../../../../common/lib/util.service'
import { EstadoRespuestaSolicitud } from '../constant'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { Documento } from '../../documentos/entity'
import { HojaRuta } from './hoja-ruta.entity'

dotenv.config()

@Check(UtilService.buildStatusCheck(EstadoRespuestaSolicitud))
@Entity({
  name: 'respuesta_solicitud',
  schema: process.env.DB_SCHEMA_HOJAS_RUTA,
})
export class RespuestaSolicitud extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla RespuestaSolicitud',
  })
  id: string

  @Column({
    type: 'bigint',
    name: 'id_documento',
    nullable: false,
    unique: true,
    comment:
      'Clave foránea de la tabla Documento que se marco como respuesta de la solicitud',
  })
  idDocumento: string

  @Column({
    type: 'bigint',
    name: 'id_hoja_ruta',
    nullable: false,
    comment:
      'Clave foránea de la tabla HojaRuta a la que se realizo la respuesta',
  })
  idHojaRuta: string

  @OneToOne(() => Documento, (documento) => documento.respuestaSolicitud)
  @JoinColumn({
    name: 'id_documento',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_id_documento',
  })
  documento: Documento

  @ManyToOne(() => HojaRuta, (hojaRuta) => hojaRuta.respuestaSolicitud)
  @JoinColumn({
    name: 'id_hoja_ruta',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_respuesta_hoja_ruta_id_hoja_ruta',
  })
  hojaRuta: HojaRuta

  constructor(data?: Partial<RespuestaSolicitud>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || EstadoRespuestaSolicitud.ACTIVO
  }
}
