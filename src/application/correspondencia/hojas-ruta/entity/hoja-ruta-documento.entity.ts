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
  OneToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm'
import { HojaRuta } from './hoja-ruta.entity'
import { Documento } from '../../documentos/entity'
import { Derivacion } from '../../derivaciones/entity'
import { EstadoHojaRutaDocumento } from '../constant'

dotenv.config()

@Check('CHK_estado', UtilService.buildStatusCheck(EstadoHojaRutaDocumento))
@Entity({
  name: 'hojas_de_ruta_documentos',
  schema: process.env.DB_SCHEMA_HOJAS_RUTA,
})
@Unique('UQ_hojaruta_documento', ['idHojaRuta', 'idDocumento'])
export class HojaRutaDocumento extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla HojaRutaDocumento',
    primaryKeyConstraintName: 'PK_id',
  })
  id: string

  @Column({
    name: 'id_hoja_ruta',
    type: 'bigint',
    nullable: false,
    comment: 'Clave foránea de la tabla HojaRuta',
  })
  idHojaRuta: string

  @Column({
    name: 'id_documento',
    type: 'bigint',
    nullable: false,
    comment: 'Clave foránea de la tabla Documento',
  })
  idDocumento: string

  @Column({
    name: 'id_derivacion',
    type: 'bigint',
    nullable: true,
    comment: 'Clave foránea de la tabla Derivacion',
  })
  idDerivacion: string | null

  @ManyToOne(() => HojaRuta, (hojaRutaDoc) => hojaRutaDoc.hojaRutaDocList, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'id_hoja_ruta',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_id_hoja_ruta',
  })
  hojaRuta: HojaRuta

  @OneToOne(() => Documento, (documento) => documento.hojaRutaDoc, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'id_documento',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_id_documento',
  })
  documento: Documento

  @ManyToOne(() => Derivacion, (derivacion) => derivacion.hojaRutaDocList)
  @JoinColumn({
    name: 'id_derivacion',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_id_derivacion',
  })
  derivacion: Derivacion

  constructor(data?: Partial<HojaRutaDocumento>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || EstadoHojaRutaDocumento.ACTIVO
  }
}
