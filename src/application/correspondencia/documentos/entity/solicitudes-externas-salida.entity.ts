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
} from 'typeorm'
import { Documento } from './documento.entity'
import { DatosEnvioSolicitudExternaSalidaJSON } from '../../bandeja-documentos/service/flujo-documento-externo.service'
import { DatosRespuestaSolicitudExternaSalidaJSON } from '../constant'
import { HojaRuta } from '../../hojas-ruta/entity'

export enum EstadoSolicitudesExternasSalida {
  ACTIVO = 'ACTIVO',
  INACTIVO = 'INACTIVO',
}

export enum SolicitudesExternasSalidaEstado {
  PENDIENTE = 'PENDIENTE',
  ENVIADO = 'ENVIADO',
  ACEPTADO = 'ACEPTADO',
  RECHAZADO = 'RECHAZADO',
}

@Check(UtilService.buildStatusCheck(EstadoSolicitudesExternasSalida))
@Entity({
  name: 'solicitudes_externas_salida',
  schema: process.env.DB_SCHEMA_DOCUMENTOS,
})
export class SolicitudesExternasSalida extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla SolicitudesExternasSalida',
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
    type: 'varchar',
    nullable: false,
    name: 'id_documento',
    comment: 'Identificador único del documento',
  })
  idDocumento: string

  @Column({
    type: 'varchar',
    nullable: false,
    name: 'estado_solicitud',
    comment: 'Estado de la solicitud que se esta enviando a otra entidad',
  })
  estadoSolicitud: SolicitudesExternasSalidaEstado

  @Column({
    type: 'jsonb',
    nullable: true,
    name: 'datos_envio',
    comment: 'Datos de la solicitud',
  })
  datos: Array<DatosEnvioSolicitudExternaSalidaJSON> | null

  @Column({
    name: 'respuesta',
    type: 'jsonb',
    nullable: true,
    comment: 'Respuesta de la solicitud',
  })
  respuesta: Array<DatosRespuestaSolicitudExternaSalidaJSON> | null

  @Column({
    type: 'boolean',
    nullable: false,
    default: false,
    name: 'esta_con_gestor',
    comment: 'Indica si la solicitud se encuentra con el gestor de salida',
  })
  estaConGestor: boolean

  @Column({
    type: 'bigint',
    nullable: true,
    name: 'id_hoja_ruta',
    comment: 'Id de la hoja de ruta asociada a la solicitud',
  })
  idHojaRuta: string

  @Column({
    type: 'bigint',
    nullable: true,
    name: 'id_gestor_salida',
    comment: 'Id del gestor de salida asociado a la solicitud',
  })
  idGestorSalida: string

  @OneToOne(() => Documento, (documento) => documento.solicitudSaliente)
  @JoinColumn({ name: 'id_documento', referencedColumnName: 'id' })
  documento: Documento

  @ManyToOne(() => HojaRuta, (hr) => hr.solicitudesExternasSalidaList)
  @JoinColumn({ name: 'id_hoja_ruta', referencedColumnName: 'id' })
  hojaRuta: HojaRuta

  constructor(data?: Partial<SolicitudesExternasSalida>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || EstadoSolicitudesExternasSalida.ACTIVO
  }
}
