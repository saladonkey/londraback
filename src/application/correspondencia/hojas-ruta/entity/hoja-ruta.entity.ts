import dotenv from 'dotenv'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'
import { EstadoHojaRuta, OrigenHojaRuta } from '../constant'
import { UtilService } from '../../../../common/lib/util.service'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { CiteHojaRuta } from '../../gestor-cites/entity'
import { HojaRutaDocumento } from './hoja-ruta-documento.entity'
import { ReferenciaHojaRuta } from './referencia-hoja-ruta.entity'
import { Derivacion } from '../../derivaciones/entity'
import { AgrupacionHojaRuta } from './agrupacion-hoja-ruta.entity'
import { ParticipanteHojaRuta } from './participante-hoja-ruta.entity'
import { ParamSolicitante } from '../../../../common/constants/parametro.enum'
import { Parametro } from '../../../parametricas/entity'
import { Organismo } from '../../../admin/organismos/entity'
import { Usuario } from '../../../../core/usuario/entity/usuario.entity'
import { Cargo } from '../../../admin/cargos/entity'
import { RespuestaSolicitud } from './respuesta-solicitud.entity'
import { AccesoHojaRuta } from '../../../compartidos/entity'
import {
  DatosOrigenHojaRutaJSON,
  DatosSolicitanteJSON,
  ParticipanteHojaRutaJSON,
} from '../types'
import { SolicitudesExternasEntrada } from '../../documentos/entity'
import { SolicitudesExternasSalida } from '../../documentos/entity/solicitudes-externas-salida.entity'

dotenv.config()

@Check(UtilService.buildStatusCheck(EstadoHojaRuta))
@Entity({
  name: 'hojas_ruta',
  schema: process.env.DB_SCHEMA_HOJAS_RUTA,
})
export class HojaRuta extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla HojaRuta',
  })
  id: string

  @Column({
    type: 'bigint',
    name: 'id_cite',
    nullable: true,
    comment: 'Clave foránea de la tabla Cite',
  })
  idCite: string | null

  @Column({
    type: 'varchar',
    name: 'asunto',
    comment: 'Asunto de la hoja de ruta',
  })
  asunto: string

  @Column({
    name: 'param_solicitante',
    length: 50,
    type: 'varchar',
    comment: 'Solicitante',
  })
  @Check(UtilService.buildCheck('param_solicitante', ParamSolicitante))
  solicitante: ParamSolicitante

  @Column({
    name: 'fecha_solicitud',
    type: 'timestamp without time zone',
    comment: 'fecha de la primera derivación',
    nullable: true,
  })
  fechaSolicitud: Date | null

  @Column({
    type: 'bigint',
    name: 'id_usuario_origen',
    nullable: false,
    comment: 'ID del usuario que creó esta hoja de ruta',
  })
  idUsuarioOrigen: string

  @Column({
    type: 'bigint',
    name: 'id_cargo_origen',
    nullable: true,
    comment: 'ID del cargo que creó esta hoja de ruta',
  })
  idCargoOrigen: string | null

  @Column({
    type: 'varchar',
    name: 'origen',
    nullable: false,
    comment:
      'Vía por la cual ingresó la hoja de ruta (por_ventanilla_digital, por_ventanilla_fisica, interno, por_servicio)',
  })
  @Check(UtilService.buildCheck('origen', OrigenHojaRuta))
  origen: OrigenHojaRuta

  @Column({
    type: 'jsonb',
    name: 'datos_origen',
    nullable: false,
    comment: 'Datos de origen de la hoja de ruta',
  })
  datosOrigen: DatosOrigenHojaRutaJSON

  @Column({
    type: 'bigint',
    name: 'id_ventanilla_origen',
    nullable: true,
    comment: 'ID de la ventanilla de origen de la hoja de ruta',
  })
  idVentanillaOrigen: string | null

  @Column({
    name: 'fecha_cierre',
    type: 'timestamp without time zone',
    comment: 'fecha de cierre',
    nullable: true,
  })
  fechaCierre: Date | null

  @Column({
    type: 'bigint',
    name: 'id_usuario_cierre',
    nullable: true,
    comment: 'ID del usuario que cerró esta hoja de ruta',
  })
  idUsuarioCierre: string | null

  @Column({
    type: 'bigint',
    name: 'id_cargo_cierre',
    nullable: true,
    comment: 'ID del cargo que cerró esta hoja de ruta',
  })
  idCargoCierre: string | null

  // TODO
  // esInterinoCargoCierre: boolean | null

  @Column({
    type: 'varchar',
    name: 'motivo_cierre',
    nullable: true,
    comment: 'Motivo de cierre de la hoja de ruta',
  })
  motivoCierre: string | null

  @Column({
    type: 'bigint',
    name: 'id_usuario_reapertura',
    nullable: true,
    comment: 'ID del usuario que reabrió esta hoja de ruta',
  })
  idUsuarioReapertura: string | null

  @Column({
    type: 'bigint',
    name: 'id_cargo_reapertura',
    nullable: true,
    comment: 'ID del cargo que reabrió esta hoja de ruta',
  })
  idCargoReapertura: string | null

  // TODO
  // esInterinoCargoReapertura: boolean | null

  @Column({
    name: 'fecha_reapertura',
    type: 'timestamp without time zone',
    nullable: true,
    comment: 'fecha de reapertura',
  })
  fechaReapertura: Date | null

  @Column({
    type: 'varchar',
    name: 'motivo_reapertura',
    nullable: true,
    comment: 'Motivo de reapertura de la hoja de ruta',
  })
  motivoReapertura: string | null

  @Column({
    name: 'fecha_anulacion',
    type: 'timestamp without time zone',
    comment: 'fecha de anulación de la hoja de ruta',
    nullable: true,
  })
  fechaAnulacion: Date | null

  @Column({
    type: 'bigint',
    name: 'id_usuario_anulacion',
    nullable: true,
    comment: 'ID del usuario que anulo esta hoja de ruta',
  })
  idUsuarioAnulacion: string | null

  @Column({
    type: 'bigint',
    name: 'id_cargo_anulacion',
    nullable: true,
    comment: 'ID del cargo que anulo esta hoja de ruta',
  })
  idCargoAnulacion: string | null

  @Column({
    type: 'bigint',
    name: 'id_organismo',
    nullable: true,
    comment:
      'Clave foránea de la tabla Organismo donde se generó la hoja de ruta',
  })
  idOrganismo: string | null

  @Column({
    type: 'bigint',
    name: 'id_hoja_ruta_padre',
    default: null,
    nullable: true,
    comment: 'Id de la hoja de ruta padre de la hoja de ruta actual (copia).',
  })
  idHojaRutaPadre: string | null

  @Column({
    type: 'jsonb',
    name: 'esta_con',
    nullable: false,
    comment:
      'Indica con que participante se encuentra la hoja de ruta actualmente.',
  })
  estaCon: ParticipanteHojaRutaJSON

  @Column({
    type: 'jsonb',
    name: 'datos_solicitante',
    nullable: false,
    comment: 'Datos del solicitante que creo la hoja de ruta',
  })
  datosSolicitante: DatosSolicitanteJSON

  @Column({
    type: 'integer',
    name: 'cantidad_usuarios_compartidos',
    default: 0,
    comment: 'Cantidad de usuarios a los que se compartió el documento',
  })
  cantidadUsuariosCompartidos: number

  @Column({
    type: 'varchar',
    name: 'remitente',
    comment: 'Nombre del remitente de la hoja de ruta',
  })
  remitente: string

  @ManyToOne(() => Parametro, (param) => param.hojaRutaList)
  @JoinColumn({ name: 'param_solicitante', referencedColumnName: 'codigo' })
  paramSolicitante: Parametro

  @OneToOne(() => CiteHojaRuta, (citeHojaRuta) => citeHojaRuta.hojaRuta)
  @JoinColumn({ name: 'id_cite', referencedColumnName: 'id' })
  cite: CiteHojaRuta

  @OneToMany(() => HojaRutaDocumento, (hojaRutaDoc) => hojaRutaDoc.hojaRuta, {
    cascade: true,
    onDelete: 'CASCADE',
  })
  hojaRutaDocList: HojaRutaDocumento[]

  @OneToMany(() => ReferenciaHojaRuta, (refHR) => refHR.hojaRuta)
  referencias: ReferenciaHojaRuta[]

  @OneToMany(() => ReferenciaHojaRuta, (refHR) => refHR.hojaRutaReferencia)
  referenciadoHojaRutaList: ReferenciaHojaRuta[]

  @OneToMany(() => Derivacion, (derivacion) => derivacion.hojaRuta)
  derivaciones: Derivacion[]

  @OneToMany(() => AgrupacionHojaRuta, (grupo) => grupo.hojaRuta)
  agrupacionHRList: AgrupacionHojaRuta[]

  @OneToMany(() => AgrupacionHojaRuta, (grupo) => grupo.hojaRutaFinalizada)
  agrupacionHRFinalizadaList: AgrupacionHojaRuta[]

  @OneToMany(() => ParticipanteHojaRuta, (part) => part.hojaRuta, {
    cascade: true,
    onDelete: 'CASCADE',
  })
  participantes: ParticipanteHojaRuta[]

  @ManyToOne(() => Organismo, (organismo) => organismo.hojaRutaList)
  @JoinColumn({ name: 'id_organismo', referencedColumnName: 'id' })
  organismo: Organismo

  @ManyToOne(() => Usuario, (usuario) => usuario.hojaRutaCierre)
  @JoinColumn({ name: 'id_usuario_cierre', referencedColumnName: 'id' })
  usuarioCierre: Usuario

  @ManyToOne(() => Usuario, (usuario) => usuario.hojaRutaSolicitud)
  @JoinColumn({ name: 'id_usuario_origen', referencedColumnName: 'id' })
  usuarioSolicitud: Usuario

  @ManyToOne(() => Cargo, (cargo) => cargo.hojaRutaCierre)
  @JoinColumn({ name: 'id_cargo_cierre', referencedColumnName: 'id' })
  cargoCierre: Cargo

  @ManyToOne(() => Usuario, (usuario) => usuario.hojaRutaReapertura)
  @JoinColumn({ name: 'id_usuario_reapertura', referencedColumnName: 'id' })
  usuarioReapertura: Usuario

  @ManyToOne(() => Cargo, (cargo) => cargo.hojaRutaReapertura)
  @JoinColumn({ name: 'id_cargo_reapertura', referencedColumnName: 'id' })
  cargoReapertura: Cargo

  @ManyToOne(() => HojaRuta, (hojaRuta) => hojaRuta.hojaRutaCopias)
  @JoinColumn({
    name: 'id_hoja_ruta_padre',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_hoja_ruta_padre',
  })
  hojaRutaPadre: HojaRuta

  @OneToMany(() => HojaRuta, (hojaRuta) => hojaRuta.hojaRutaPadre)
  hojaRutaCopias: HojaRuta[]

  @OneToMany(
    () => RespuestaSolicitud,
    (respuestaSolicitud) => respuestaSolicitud.hojaRuta
  )
  respuestaSolicitud: RespuestaSolicitud[]

  @OneToMany(() => AccesoHojaRuta, (accesoHR) => accesoHR.hojaRuta)
  accesoHojaRutaList: AccesoHojaRuta[]

  @OneToOne(
    () => SolicitudesExternasEntrada,
    (solicitudSalida) => solicitudSalida.hojaRuta
  )
  solicitudesExternasEntrada: SolicitudesExternasEntrada

  @OneToMany(() => SolicitudesExternasSalida, (solicitud) => solicitud.hojaRuta)
  solicitudesExternasSalidaList: SolicitudesExternasSalida[]

  constructor(data: Partial<HojaRuta>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || EstadoHojaRuta.NUEVO
  }
}
