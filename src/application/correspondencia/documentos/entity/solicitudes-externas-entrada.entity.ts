import { UtilService } from '../../../../common/lib/util.service'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'

import dotenv from 'dotenv'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { HojaRuta } from '../../hojas-ruta/entity'
import {
  DatosRecibidosJSON,
  DatosRespuestaJSON,
  DescargasPendientesSolicitudExternaEntrada,
} from '../constant'
import { ParticipanteHojaRutaJSON } from '../../hojas-ruta/types'
import { OrigenHojaRuta } from '../../hojas-ruta/constant'
dotenv.config()

export enum EstadoSolicitudExternaEntrada {
  ACTIVO = 'ACTIVO',
  INACTIVO = 'INACTIVO',
}

@Check(UtilService.buildStatusCheck(EstadoSolicitudExternaEntrada))
@Entity({
  name: 'solicitudes_externas_entrada',
  schema: process.env.DB_SCHEMA_DOCUMENTOS,
})
export class SolicitudesExternasEntrada extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla SolicitudesExternasEntrada',
  })
  id: string

  @Column({
    type: 'varchar',
    nullable: false,
    name: 'id_transaction',
    unique: true,
    comment: 'Identificador único de la solicitud',
  })
  idTransaccion: string

  @Column({
    type: 'jsonb',
    nullable: false,
    name: 'datos_recibidos',
    comment: 'Datos recibidos de la solicitud externa de entrada',
  })
  datosRecibidos: DatosRecibidosJSON

  @Column({
    type: 'jsonb',
    nullable: false,
    name: 'datos_respuesta',
    comment: 'Datos enviados como respuesta a esta solicitud',
  })
  datosRespuesta: DatosRespuestaJSON

  @Column({
    type: 'bigint',
    name: 'id_hoja_ruta',
    nullable: false,
    comment: 'Clave foránea de la tabla HojaRutaDocumento',
  })
  idHojaRuta: string

  @Column({
    type: 'jsonb',
    nullable: true,
    name: 'descargas_pendientes',
    comment: 'Descargas pendientes de los archivos de la solicitud externa',
  })
  descargasPendientes: DescargasPendientesSolicitudExternaEntrada[]

  @Column({
    type: 'varchar',
    nullable: true,
    name: 'cite_hr',
    comment: 'CITE de la hoja de ruta que se creo internamente',
  })
  citeHR: string | null

  @Column({
    type: 'jsonb',
    name: 'esta_con',
    nullable: false,
    comment:
      'Indica con que participante se encuentra la hoja de ruta actualmente.',
  })
  estaCon: ParticipanteHojaRutaJSON

  @Column({
    type: 'varchar',
    name: 'remitente',
    nullable: false,
    comment: 'Nombre del remitente de la hoja de ruta (Institución o persona)',
  })
  remitente: string

  @Column({
    type: 'varchar',
    name: 'origen_entrada',
    nullable: false,
    comment: 'Origen de la entrada de la solicitud',
  })
  origenEntrada: OrigenHojaRuta

  @OneToOne(() => HojaRuta, (hojaRuta) => hojaRuta.solicitudesExternasEntrada)
  @JoinColumn({ name: 'id_hoja_ruta', referencedColumnName: 'id' })
  hojaRuta: HojaRuta

  constructor(data?: Partial<SolicitudesExternasEntrada>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || EstadoSolicitudExternaEntrada.ACTIVO
  }
}
