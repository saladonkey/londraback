import dotenv from 'dotenv'
import { AuditoriaEntity } from '../../../common/entity/auditoria.entity'
import { UtilService } from '../../../common/lib/util.service'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm'
import { ParametroValidacionEstado } from '../constant'

dotenv.config()

@Check(UtilService.buildStatusCheck(ParametroValidacionEstado))
@Entity({
  name: 'parametros_validacion',
  schema: process.env.DB_SCHEMA_PARAMETRICAS,
})
export class ParametroValidacion extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla ParámetroValidacion',
  })
  id: string

  @Column({
    length: 15,
    type: 'varchar',
    comment: 'Grupo de validación del parámetro',
  })
  grupo: string

  @Column({
    length: 50,
    type: 'varchar',
    comment: 'Nombre del campo a validar',
  })
  campo: string

  @Column({
    length: 50,
    type: 'varchar',
    comment: 'Tipo de validación Ej. Tamanio, Extensión, etc.',
  })
  tipoValidacion: string

  @Column({
    type: 'integer',
    nullable: false,
    comment: 'Valor de la validación Ej. 5',
  })
  valor: number

  constructor(data?: Partial<ParametroValidacion>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || ParametroValidacionEstado.ACTIVO
  }
}
