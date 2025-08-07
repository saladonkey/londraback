import dotenv from 'dotenv'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { UtilService } from '../../../../common/lib/util.service'
import { Usuario } from '../../../../core/usuario/entity/usuario.entity'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'
import { CiteDocumento } from '../../gestor-cites/entity'
import { FirmaAprobDocumento } from '../../aprobaciones-firmas/entity'
import { ParticipanteDoc } from './participante-doc.entity'
import { ReferenciaDoc } from './referencia-doc.entity'
import { HojaRutaDocumento } from '../../hojas-ruta/entity'
import { DatoDocumento } from './dato-documento.entity'
import { ConfigDocJSON, EstadoDocumento, ResumenJSON } from '../constant'
import { ArchivoAdjunto } from './archivo-adjunto.entity'
import { ArchivoGenerado } from './archivo-generado.entity'
import { RevisionDoc } from '../../revisiones-doc/entity'
import { Derivacion } from '../../derivaciones/entity'
import { Organismo } from '../../../admin/organismos/entity'
import { PlantillaDocumento } from './plantilla-documento.entity'
import { UsuarioCargo } from '../../../admin/cargos/entity'
import { RespuestaSolicitud } from '../../hojas-ruta/entity'
import { AccesoDocumento } from '../../../compartidos/entity'
import { ReferenciaDocExterno } from './referencia-doc-externo.entity'
import { SolicitudesExternasSalida } from './solicitudes-externas-salida.entity'

dotenv.config()

@Check(UtilService.buildStatusCheck(EstadoDocumento))
@Entity({
  name: 'documentos',
  schema: process.env.DB_SCHEMA_DOCUMENTOS,
})
export class Documento extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla Documento',
  })
  id: string

  @Column({
    type: 'jsonb',
    nullable: false,
    comment: 'Resúmen de datos del documento',
  })
  resumen: ResumenJSON

  @Index()
  @Column({
    type: 'varchar',
    length: 8,
    nullable: true,
    name: 'codigo_verificacion',
    comment: 'Código de verificación del documento',
  })
  codigoVerificacion: string | null

  @Column({
    type: 'bigint',
    name: 'id_cite',
    unique: true,
    nullable: true,
    comment: 'Clave foránea de la tabla Cite',
  })
  idCite: string | null

  @Column({
    type: 'bigint',
    name: 'id_plantilla_documento',
    unique: true,
    foreignKeyConstraintName: 'fk_documento_plantilla',
    comment: 'Clave foránea de la tabla Plantilla',
  })
  idPlantillaDocumento: string

  @Column({
    type: 'bigint',
    name: 'id_usuario_propietario',
    comment: 'Clave foránea de la tabla Usuario',
  })
  idUsuarioPropietario: string

  @Column({
    name: 'fecha_anulacion',
    type: 'timestamp without time zone',
    comment: 'fecha de anulación del documento',
    nullable: true,
  })
  fechaAnulacion: Date | null

  @Column({
    type: 'bigint',
    name: 'id_usuario_anulacion',
    nullable: true,
    comment: 'ID del usuario que anulo el documento',
  })
  idUsuarioAnulacion: string | null

  @Column({
    type: 'bigint',
    name: 'id_cargo_anulacion',
    nullable: true,
    comment: 'ID del cargo que anulo el documento',
  })
  idCargoAnulacion: string | null

  @Column({
    type: 'bigint',
    name: 'id_documento_anulacion',
    nullable: true,
    comment: 'ID del documento que formo parte de la anulación del documento',
  })
  idDocumentoAnulacion: string | null

  @Column({
    type: 'jsonb',
    nullable: true,
    comment: 'Parámetros de configuración del documento',
  })
  config: ConfigDocJSON | null

  @OneToOne(() => Documento, (revDoc) => revDoc.documentoAnulacion)
  @JoinColumn({ name: 'id_documento_anulacion', referencedColumnName: 'id' })
  documentoAnulacion: Documento | null

  @OneToOne(() => PlantillaDocumento, (plantilla) => plantilla.documento, {
    cascade: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'id_plantilla_documento', referencedColumnName: 'id' })
  plantillaDoc: PlantillaDocumento

  @Column({
    type: 'bigint',
    name: 'id_organismo',
    nullable: true,
    comment:
      'Clave foránea de la tabla Organismo donde se generó el documento, el valor puede ser null porque desde una ventanilla digital el documento no pertenece a un organismo',
  })
  idOrganismo: string | null

  @Column({
    type: 'bigint',
    name: 'tamanio_archivo_generado',
    default: 0,
    comment: 'Tamaño del archivo generado',
  })
  tamanioArchivoGenerado: number

  @Column({
    type: 'bigint',
    name: 'tamanio_archivos_adjuntos',
    default: 0,
    comment: 'Suma total del tamaño de los archivos adjuntos',
  })
  tamanioArchivosAdjuntos: number

  @Column({
    type: 'integer',
    name: 'cantidad_usuarios_compartidos',
    default: 0,
    comment: 'Cantidad de usuarios a los que se compartio el documento',
  })
  cantidadUsuariosCompartidos: number

  @Column({
    name: 'adjuntos_aprobados_firmados',
    type: 'boolean',
    default: false,
    comment: 'Indica si todos los adjuntos han sido aprobados o firmados',
  })
  adjuntosAprobadosFirmados: boolean

  @ManyToOne(() => Usuario, (usuario) => usuario.documentos)
  @JoinColumn({ name: 'id_usuario_propietario', referencedColumnName: 'id' })
  usuarioPropietario: Usuario

  @ManyToOne(() => Organismo, (organismo) => organismo.documentoList)
  @JoinColumn({ name: 'id_organismo', referencedColumnName: 'id' })
  organismo: Organismo

  @OneToOne(() => CiteDocumento, (citeDocumento) => citeDocumento.documento)
  @JoinColumn({
    name: 'id_cite',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_id_cite_documento',
  })
  cite: CiteDocumento

  @OneToMany(() => DatoDocumento, (datoDocumento) => datoDocumento.documento, {
    cascade: true,
    onDelete: 'CASCADE',
  })
  datos: DatoDocumento[]

  @OneToMany(() => FirmaAprobDocumento, (firma) => firma.documento)
  firmaAprobList: FirmaAprobDocumento[]

  @OneToMany(() => ArchivoAdjunto, (archivoAdjunto) => archivoAdjunto.documento)
  archivoAdjuntoList: ArchivoAdjunto[]

  @OneToOne(() => ArchivoGenerado, (archivo) => archivo.documento, {
    cascade: true,
    onDelete: 'CASCADE',
  })
  archivoGenerado: ArchivoGenerado | null

  @OneToMany(() => ParticipanteDoc, (participante) => participante.documento, {
    cascade: true,
    onDelete: 'CASCADE',
  })
  participantes: ParticipanteDoc[]

  @OneToMany(() => ReferenciaDoc, (referenciaDoc) => referenciaDoc.documento, {
    cascade: true,
    onDelete: 'CASCADE',
  })
  referencias: ReferenciaDoc[]

  @OneToMany(() => ReferenciaDoc, (refDoc) => refDoc.documentoReferencia)
  referenciadoList: ReferenciaDoc[]

  @OneToMany(() => ReferenciaDocExterno, (refDoc) => refDoc.documento, {
    cascade: true,
    onDelete: 'CASCADE',
  })
  referenciasDocExterno: ReferenciaDocExterno[]

  @OneToMany(() => Derivacion, (derivacion) => derivacion.documentoPrincipal, {
    cascade: true,
    onDelete: 'CASCADE',
  })
  derivaciones: Derivacion[]

  @OneToOne(() => HojaRutaDocumento, (hojaRutaDoc) => hojaRutaDoc.documento, {
    cascade: true,
    onDelete: 'CASCADE',
  })
  hojaRutaDoc: HojaRutaDocumento

  @OneToOne(() => RevisionDoc, (revDoc) => revDoc.documento)
  revisionDoc: RevisionDoc | null

  @OneToMany(() => UsuarioCargo, (usuarioCargo) => usuarioCargo.docInterino)
  usuarioCargo: UsuarioCargo[]

  @OneToOne(
    () => RespuestaSolicitud,
    (respuestaSolicitud) => respuestaSolicitud.documento
  )
  respuestaSolicitud: RespuestaSolicitud

  @OneToMany(() => AccesoDocumento, (accesoDoc) => accesoDoc.documento)
  accesoDocumentoList: AccesoDocumento[]

  @OneToOne(() => SolicitudesExternasSalida, (solicitud) => solicitud.documento)
  solicitudSaliente: SolicitudesExternasSalida

  constructor(data?: Partial<Documento>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || EstadoDocumento.BORRADOR
  }
}
