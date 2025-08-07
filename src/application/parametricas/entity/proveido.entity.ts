import { UtilService } from '../../../common/lib/util.service'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm'
import dotenv from 'dotenv'
import { AuditoriaEntity } from '../../../common/entity/auditoria.entity'
import { ProveidoEstado } from '../constant'

dotenv.config()

@Check(UtilService.buildStatusCheck(ProveidoEstado))
@Entity({
  name: 'proveidos',
  schema: process.env.DB_SCHEMA_PARAMETRICAS,
})
export class Proveido extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla Proveido',
  })
  id: string

  @Column({
    length: 255,
    type: 'varchar',
    unique: true,
    comment: 'Mensaje para el usuario al que se le deriva',
  })
  proveido: string

  constructor(data?: Partial<Proveido>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || ProveidoEstado.ACTIVO
  }
}
