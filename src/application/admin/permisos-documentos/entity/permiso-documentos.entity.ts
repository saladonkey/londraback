import { UtilService } from '../../../../common/lib/util.service'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm'
import dotenv from 'dotenv'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import {
  PermisoDocumentosEstado,
  TipoDestinoPermisosDocumentosEnum,
  TipoOrigenPermisosDocumentosEnum,
} from '../constant'
import { DetallePermisoDocumentos } from './detalle-permiso.entity'

dotenv.config()

@Check(UtilService.buildStatusCheck(PermisoDocumentosEstado))
@Unique(['idOrigen', 'tipoOrigen', 'idDestino', 'tipoDestino'])
@Entity({
  name: 'permisos_documentos',
  schema: process.env.DB_SCHEMA_ADMINISTRACION,
})
export class PermisoDocumentos extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla PermisoDocumentos',
  })
  id: string

  @Column({
    name: 'id_origen',
    type: 'bigint',
    comment: 'Id de la tabla origen (id_organismo | id_usuario)',
  })
  idOrigen: string

  @Column({
    name: 'tipo_origen',
    length: 50,
    type: 'varchar',
    comment: 'Tabla origen (organismo | usuario)',
  })
  tipoOrigen: TipoOrigenPermisosDocumentosEnum

  @Column({
    name: 'id_destino',
    type: 'bigint',
    comment: 'Id de la tabla destino (id_organismo | id_usuario)',
  })
  idDestino: string

  @Column({
    name: 'tipo_destino',
    length: 50,
    type: 'varchar',
    comment: 'Tabla destino (organismo | usuario)',
  })
  tipoDestino: TipoDestinoPermisosDocumentosEnum

  @Column({
    name: 'tipo_documentos',
    type: 'varchar',
    comment:
      'tipo clasificación de documentos (RESERVADO,SECRETO,PUBLICO,CONFIDENCIAL)',
  })
  tipoDocumentos: string

  @OneToMany(
    () => DetallePermisoDocumentos,
    (detalles) => detalles.permisoDocumento
  )
  detallesPermiso: DetallePermisoDocumentos[]
  // TODO
  // fecha_registro

  constructor(data?: Partial<PermisoDocumentos>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || PermisoDocumentosEstado.ACTIVO
  }
}
