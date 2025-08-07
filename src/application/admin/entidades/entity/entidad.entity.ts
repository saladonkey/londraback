import { UtilService } from '../../../../common/lib/util.service'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm'
import dotenv from 'dotenv'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { EntidadEstado, TipoInstancia } from '../constant'
import { CiudadanoEntidad } from '../../ciudadano-entidad/entity'
import { LONGITUD_MAXIMA_NOMBRE_ENTIDAD_ORGANISMO } from '../../../../common/constants'
import { EntidadContactosDto } from '../dto/editar-entidad-contactos.dto'

dotenv.config()

@Check(UtilService.buildStatusCheck(EntidadEstado))
@Entity({
  name: 'entidades',
  schema: process.env.DB_SCHEMA_ADMINISTRACION,
})
export class Entidad extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla Entidad',
  })
  id: string

  @Column({
    length: LONGITUD_MAXIMA_NOMBRE_ENTIDAD_ORGANISMO,
    type: 'varchar',
    unique: true,
    comment: 'Nombre de la entidad',
  })
  nombre: string

  @Column({
    length: 255,
    type: 'varchar',
    unique: true,
    comment: 'Sigla de la entidad',
  })
  sigla: string

  @Column({
    name: 'tipo_instancia',
    length: 15,
    type: 'varchar',
    default: TipoInstancia.NACIONAL,
    comment: `Tipo de instancia (${TipoInstancia.toString()})`,
  })
  @Check(UtilService.buildCheck('tipo_instancia', TipoInstancia))
  tipoInstancia: string

  @Column({
    name: 'id_entidad_gob_bo',
    type: 'varchar',
    nullable: false,
    comment: 'Id de la entidad en el sistema de entidades de gob.bo',
  })
  idEntidadGobBo: string

  @Column({
    name: 'logo',
    type: 'varchar',
    nullable: true,
    comment: 'Nombre de la imagen del logo de la entidad',
  })
  logo: string | null

  @Column({
    name: 'color_tema',
    type: 'varchar',
    nullable: true,
    comment: 'Color de tema de la entidad',
  })
  colorTema: string | null

  @Column({
    type: 'jsonb',
    name: 'contactos',
    nullable: true,
    comment: 'Detalle de contactos del entidad inicial.',
  })
  contactos: EntidadContactosDto | null

  @Column({
    type: 'boolean',
    default: false,
    comment: `Indica si la configuración inicial ha sido compeltada`,
  })
  completado: boolean

  @OneToMany(() => CiudadanoEntidad, (usuarioEntidad) => usuarioEntidad.entidad)
  entidadUsuario: CiudadanoEntidad[]

  constructor(data?: Partial<Entidad>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || EntidadEstado.ACTIVO
  }
}
