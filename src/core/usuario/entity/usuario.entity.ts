import { UtilService } from '../../../common/lib/util.service'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm'
import { UsuarioRol } from '../../authorization/entity/usuario-rol.entity'
import { Persona } from './persona.entity'
import dotenv from 'dotenv'
import { AuditoriaEntity } from '../../../common/entity/auditoria.entity'
import { Status } from '../../../common/constants'
import {
  Documento,
  ParticipanteDoc,
} from '../../../application/correspondencia/documentos/entity'
import {
  HojaRuta,
  ParticipanteHojaRuta,
} from '../../../application/correspondencia/hojas-ruta/entity'
import {
  UsuarioGestorCorrespondencia,
  UsuarioSecretario,
  UsuarioVentanilla,
} from '../../../application/admin/usuarios-internos/entity'
import {
  TrayectoriaUsuarioCargo,
  UsuarioCargo,
} from '../../../application/admin/cargos/entity'
import {
  ComisionUsuario,
  TrayectoriaComisionUsuario,
} from '../../../application/admin/organismos/entity'
import { Derivacion } from '../../../application/correspondencia/derivaciones/entity'
import { UsuarioJustificacion } from '../../../application/admin/usuarios-internos/entity/usuario-justificacion.entity'
import { PreferenciasDto } from '../dto/actualizar-usuario.dto'
import { Etiqueta } from '../../../application/correspondencia/etiquetas/entity'
import {
  AccesoDocumento,
  AccesoHojaRuta,
} from '../../../application/compartidos/entity'

dotenv.config()

export const UsuarioEstado = {
  ACTIVE: Status.ACTIVE,
  INACTIVE: Status.INACTIVE,
  CREATE: Status.CREATE,
  PENDING: Status.PENDING,
  BAJA: Status.BAJA,
}

@Check('CHK__estado', UtilService.buildStatusCheck(UsuarioEstado))
@Unique('UQ_usuario', ['usuario'])
@Unique('UQ_correo_electronico', ['correoElectronico'])
@Entity({
  name: 'usuarios',
  schema: process.env.DB_SCHEMA_USUARIOS,
  comment: 'Contiene el registro de todos los usuarios',
})
export class Usuario extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla Usuario',
    primaryKeyConstraintName: 'PK_id_usuario',
  })
  id: string

  @Column({
    length: 50,
    type: 'varchar',
    comment: 'nombre de usuario, usualmente carnet de identidad',
  })
  usuario: string

  @Column({
    length: 255,
    type: 'varchar',
    comment: 'contraseña del usuario',
  })
  contrasena: string

  @Column({
    name: 'ciudadania_digital',
    type: 'boolean',
    default: false,
    comment: 'índica si el usuario tiene habilitada la ciudadanía digital',
  })
  ciudadaniaDigital: boolean

  @Column({
    name: 'correo_electronico',
    type: 'varchar',
    nullable: true,
    comment: 'correo electrónico del usuario',
  })
  correoElectronico?: string | null

  @Column({
    type: 'integer',
    default: 0,
    comment: 'número de intentos de inicio de sesión fallidos',
  })
  intentos: number

  @Index('IDX_codigo_desbloqueo')
  @Column({
    name: 'codigo_desbloqueo',
    length: 100,
    nullable: true,
    type: 'varchar',
    comment: 'código de desbloqueo de la cuenta de usuario',
  })
  codigoDesbloqueo?: string | null

  @Index('IDX_codigo_recuperacion')
  @Column({
    name: 'codigo_recuperacion',
    length: 100,
    nullable: true,
    type: 'varchar',
    comment: 'código de recuperación de la cuenta de usuario',
  })
  codigoRecuperacion?: string | null

  @Index('IDX_codigo_transaccion')
  @Column({
    name: 'codigo_transaccion',
    length: 100,
    nullable: true,
    type: 'varchar',
    comment: 'código de transacción de la cuenta de usuario',
  })
  codigoTransaccion?: string | null

  @Index('IDX_codigo_activacion')
  @Column({
    name: 'codigo_activacion',
    length: 100,
    nullable: true,
    type: 'varchar',
    comment: 'código de activación de la cuenta de usuario',
  })
  codigoActivacion?: string | null

  @Column({
    name: 'fecha_bloqueo',
    type: 'timestamp without time zone',
    nullable: true,
    comment: 'fecha de bloqueo de la cuenta de usuario',
  })
  fechaBloqueo?: Date | null

  @Column({
    name: 'id_persona',
    type: 'bigint',
    nullable: false,
    comment: 'clave foránea que referencia la tabla de Personas',
  })
  idPersona: string

  @Column({
    length: 255,
    name: 'justificacion_cambio_estado',
    type: 'varchar',
    default: '',
    comment: 'Detalle o razón por la cual se realizó el cambio de estado',
  })
  justificacionCambioEstado: string

  @Column({
    type: 'jsonb',
    name: 'preferencias',
    nullable: true,
    comment:
      'Preferencias del usuario, como tema, color de contraste, vista de bandeja y rotación automática.',
  })
  preferencias: PreferenciasDto

  @OneToMany(() => UsuarioRol, (usuarioRol) => usuarioRol.usuario)
  usuarioRol: UsuarioRol[]

  @ManyToOne(() => Persona, (persona) => persona.usuarios, {
    nullable: false,
  })
  @JoinColumn({
    name: 'id_persona',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_id_persona',
  })
  persona: Persona

  @OneToMany(() => UsuarioCargo, (usuarioCargo) => usuarioCargo.usuario)
  usuarioCargo: UsuarioCargo[]

  @OneToMany(
    () => TrayectoriaUsuarioCargo,
    (historicoUsuarioCargo) => historicoUsuarioCargo.usuario
  )
  historicoUsuarioCargo: TrayectoriaUsuarioCargo[]

  @OneToMany(
    () => TrayectoriaComisionUsuario,
    (historicoUsuarioCargo) => historicoUsuarioCargo.usuario
  )
  historicoComision: TrayectoriaComisionUsuario[]

  @OneToMany(
    () => ComisionUsuario,
    (historicoUsuarioCargo) => historicoUsuarioCargo.usuario
  )
  usuarioComision: ComisionUsuario[]

  // RELACIÓN CON DOCUMENTOS
  @OneToMany(() => Documento, (documento) => documento.usuarioPropietario)
  documentos: Documento[]

  @OneToMany(() => Derivacion, (derivacion) => derivacion.usuarioAtencion)
  derivaciones: Derivacion[]

  @OneToMany(
    () => ParticipanteHojaRuta,
    (participanteHojaRuta) => participanteHojaRuta.usuario
  )
  participanteHojaRutaList: ParticipanteHojaRuta[]

  @OneToMany(
    () => UsuarioVentanilla,
    (usuarioVentanilla) => usuarioVentanilla.usuario
  )
  usuarioVentanillaList: UsuarioVentanilla[]

  @OneToMany(
    () => UsuarioJustificacion,
    (UsuarioJustificacion) => UsuarioJustificacion.usuario
  )
  usuarioJustificacionList: UsuarioJustificacion[]

  @OneToMany(
    () => UsuarioGestorCorrespondencia,
    (gestorCorrespondencia) => gestorCorrespondencia.usuario
  )
  usuarioGestorList: UsuarioGestorCorrespondencia[]

  @OneToMany(
    () => UsuarioSecretario,
    (usuarioSecretario) => usuarioSecretario.usuario
  )
  usuarioSecretario: UsuarioSecretario[]

  @OneToMany(() => ParticipanteDoc, (participante) => participante.documento)
  participanteDocList: ParticipanteDoc[]

  @OneToMany(() => HojaRuta, (hojaRuta) => hojaRuta.usuarioCierre)
  hojaRutaCierre: HojaRuta[]

  @OneToMany(() => HojaRuta, (hojaRuta) => hojaRuta.usuarioSolicitud)
  hojaRutaSolicitud: HojaRuta[]

  @OneToMany(() => HojaRuta, (hojaRuta) => hojaRuta.usuarioReapertura)
  hojaRutaReapertura: HojaRuta[]

  @OneToMany(() => Etiqueta, (etiqueta) => etiqueta.usuario)
  etiquetaList: Etiqueta[]

  @OneToMany(() => AccesoDocumento, (accesoDoc) => accesoDoc.usuario)
  accesoDocumentoList: AccesoDocumento[]

  @OneToMany(() => AccesoHojaRuta, (accesoHR) => accesoHR.usuario)
  accesoHojaRutaList: AccesoHojaRuta[]

  constructor(data?: Partial<Usuario>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || UsuarioEstado.ACTIVE
  }
}
