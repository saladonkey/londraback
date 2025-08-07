import { UtilService } from '../../../common/lib/util.service'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm'
import { EstadoAccesoDocumento } from '../constant'
import { AuditoriaEntity } from '../../../common/entity/auditoria.entity'
import { Usuario } from '../../../core/usuario/entity/usuario.entity'
import { Documento } from '../../correspondencia/documentos/entity'
import { Organismo } from '../../admin/organismos/entity'

@Check(UtilService.buildStatusCheck(EstadoAccesoDocumento))
@Entity({
  name: 'accesos_documentos',
  schema: process.env.DB_SCHEMA_DOCUMENTOS,
})
@Unique('uk_usuario_documento', ['idUsuario', 'idDocumento'])
export class AccesoDocumento extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla AccesoDocumento',
    primaryKeyConstraintName: 'PK_id_accesos_documentos',
  })
  id: string

  @Column({
    type: 'bigint',
    name: 'id_documento',
    nullable: false,
    comment: 'Id del documento para el que se configuran los accesos',
  })
  idDocumento: string

  @Column({
    type: 'bigint',
    name: 'id_usuario',
    nullable: true,
    comment: 'Usuario que tiene acceso al documento',
  })
  idUsuario: string | null

  @Column({
    type: 'bigint',
    name: 'id_organismo',
    nullable: true,
    comment: 'Organismo que tiene acceso al documento',
  })
  idOrganismo: string | null

  @Column({
    type: 'boolean',
    name: 'compartido_por_admin',
    default: false,
    comment: 'Indica si el documento fué compartido por el admin',
  })
  compartidoPorAdmin: boolean

  @Column({
    type: 'boolean',
    name: 'compartido_por_otro_usuario',
    default: false,
    comment: 'Indica si el documento fué compartido por otro usuario',
  })
  compartidoPorOtroUsuario: boolean

  @Column({
    type: 'boolean',
    name: 'por_clasificacion',
    default: false,
    comment:
      'Indica si se tiene acceso a este documento según su clasificación',
  })
  porClasificacion: boolean

  @Column({
    type: 'boolean',
    name: 'por_participar_en_documento',
    default: false,
    comment:
      'Indica si se tiene acceso a este documento por participar en el flujo de aprobación del mismo',
  })
  porParticiparEnDocumento: boolean

  @Column({
    type: 'boolean',
    name: 'por_participar_en_hojaruta',
    default: false,
    comment:
      'Indica si se tiene acceso a este documento por que se le ha derivado la hoja de ruta',
  })
  porParticiparEnHojaruta: boolean

  @Column({
    name: 'fecha_expiracion',
    type: 'timestamp without time zone',
    comment: 'Fecha en la que expirará el acceso al documento',
    nullable: true,
  })
  fechaExpiracion: Date | null

  @ManyToOne(() => Usuario, (usuario) => usuario.accesoDocumentoList)
  @JoinColumn({
    name: 'id_usuario',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_id_usuario',
  })
  usuario: Usuario

  @ManyToOne(() => Documento, (doc) => doc.accesoDocumentoList)
  @JoinColumn({
    name: 'id_documento',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_id_documento',
  })
  documento: Documento

  @ManyToOne(() => Organismo, (organismo) => organismo.accesoDocumentoList)
  @JoinColumn({
    name: 'id_organismo',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_id_organismo',
  })
  organismo: Organismo

  constructor(data?: Partial<AccesoDocumento>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = EstadoAccesoDocumento.ACTIVO
  }
}
