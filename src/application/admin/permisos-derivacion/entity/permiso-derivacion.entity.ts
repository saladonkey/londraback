import { UtilService } from '../../../../common/lib/util.service'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm'
import dotenv from 'dotenv'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import {
  PermisoDerivacionEstado,
  TipoPermisosDerivacionEnum,
} from '../constant'

dotenv.config()

@Check(UtilService.buildStatusCheck(PermisoDerivacionEstado))
@Unique(['idOrigen', 'tipoOrigen', 'idDestino', 'tipoDestino'])
@Entity({
  name: 'permisos_derivacion',
  schema: process.env.DB_SCHEMA_ADMINISTRACION,
})
export class PermisoDerivacion extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla PermisoDerivacion',
  })
  id: string

  @Column({
    name: 'id_origen',
    type: 'bigint',
    comment:
      'Id de la tabla origen (id_organismo | id_cargo | id_ventanilla | id_gestor_correspondencia)',
  })
  idOrigen: string

  @Column({
    name: 'tipo_origen',
    length: 50,
    type: 'varchar',
    comment:
      'Tabla origen (organismo | cargo | ventanilla | gestor_correspondencia)',
  })
  tipoOrigen: TipoPermisosDerivacionEnum

  @Column({
    name: 'id_destino',
    type: 'bigint',
    comment:
      'Id de la tabla destino (id_organismo | id_cargo | id_ventanilla | id_gestor_correspondencia)',
  })
  idDestino: string

  @Column({
    name: 'tipo_destino',
    length: 50,
    type: 'varchar',
    comment:
      'Tabla destino (organismo | cargo | ventanilla | gestor_correspondencia)',
  })
  tipoDestino: TipoPermisosDerivacionEnum

  // TODO
  // fecha_registro

  constructor(data?: Partial<PermisoDerivacion>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || PermisoDerivacionEstado.ACTIVO
  }
}
