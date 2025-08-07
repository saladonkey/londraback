import { UtilService } from '../../../../common/lib/util.service'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm'
import dotenv from 'dotenv'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { DestinatarioEstado } from '../constant'
import { ParamTipoDestinatario } from '../../../../common/constants/parametro.enum'

dotenv.config()

@Check(UtilService.buildStatusCheck(DestinatarioEstado))
@Entity({
  name: 'destinatarios',
  schema: process.env.DB_SCHEMA_ADMINISTRACION,
})
export class Destinatario extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla Destinatario',
  })
  id: string

  @Column({
    length: 150,
    type: 'varchar',
    unique: true,
    comment: 'Nombre del destinatario',
  })
  nombre: string

  @Column({
    length: 250,
    type: 'varchar',
    unique: false,
    nullable: true,
    comment: 'Nombre de la entidad',
  })
  nombreEntidad: string | null

  @Column({
    name: 'id_entidad_gob_bo',
    type: 'varchar',
    nullable: true,
    comment: 'Id de la entidad en el sistema de entidades de gob.bo',
  })
  idEntidadGobBo: string | null

  @Column({
    length: 150,
    type: 'varchar',
    nullable: true,
    comment: 'Cargo del destinatario',
  })
  cargo: string | null

  @Column({
    length: 150,
    type: 'varchar',
    nullable: true,
    comment: 'Dirección del destinatario',
  })
  direccion: string | null

  @Column({
    length: 150,
    type: 'varchar',
    nullable: true,
    comment: 'Tipo de destinatario',
  })
  tipo: ParamTipoDestinatario | null

  @Column({
    name: 'habilitado_en_nido',
    type: 'boolean',
    comment: `Indica si el destinatario (entidad pública) se encuentra registrado y habilitado en el Nido de Londras`,
    nullable: true,
  })
  habilitadoEnNido: boolean | null

  constructor(data?: Partial<Destinatario>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || DestinatarioEstado.ACTIVO
  }
}
