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
import dotenv from 'dotenv'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { PermisoDocumentosEstado } from '../constant'
import { PermisoDocumentos } from './permiso-documentos.entity'

dotenv.config()

@Check(UtilService.buildStatusCheck(PermisoDocumentosEstado))
@Entity({
  name: 'detalle_permisos_documentos',
  schema: process.env.DB_SCHEMA_ADMINISTRACION,
})
export class DetallePermisoDocumentos extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla  DetallePermisoDocumentos',
  })
  id: string

  @Column({
    name: 'id_permiso_documento',
    type: 'bigint',
    comment: 'Id de la tabla origen (permisos documentos)',
  })
  idPermisoDocumento: string

  @ManyToOne(() => PermisoDocumentos, (permiso) => permiso.detallesPermiso, {
    nullable: false,
  })
  @JoinColumn({
    name: 'id_permiso_documento',
    referencedColumnName: 'id',
  })
  permisoDocumento: PermisoDocumentos

  @Column({
    name: 'id_plantilla',
    length: 50,
    type: 'varchar',
    comment: 'Id de platilla de documento',
    nullable: true,
  })
  idPlantilla?: string

  @Column({
    name: 'id_documento',
    length: 50,
    type: 'varchar',
    comment: 'Id de documento',
    nullable: true,
  })
  idDocumento?: string

  // TODO
  // fecha_registro

  constructor(data?: Partial<DetallePermisoDocumentos>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || PermisoDocumentosEstado.ACTIVO
  }
}
