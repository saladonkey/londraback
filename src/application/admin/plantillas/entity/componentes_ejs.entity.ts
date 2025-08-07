import { UtilService } from '../../../../common/lib/util.service'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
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
import { Componente } from './componente.entity'

enum EstadoComponenteEjs {
  ACTIVO = 'ACTIVO',
  INACTIVO = 'INACTIVO',
}

/**
 * Al agregar o modificar un componente se debe actualizar la versión
 * por otro lado se debe crear un registro en la tabla datos_plantilla_documento
 * para crear una nueva versión de las plantillas que existen con esos componentes
 */

@Unique(['idComponente', 'version'])
@Check(UtilService.buildStatusCheck(EstadoComponenteEjs))
@Entity({
  name: 'componentes_ejs',
  schema: process.env.DB_SCHEMA_ADMINISTRACION,
})
export class ComponentesEjs extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla Componentes EJS',
  })
  id: string

  @Column({
    name: 'id_componente',
    type: 'bigint',
    nullable: false,
    comment: 'Clave foranea que referencia la tabla Componente',
  })
  idComponente: string

  @Column({
    type: 'text',
    comment: 'Contenido HTML del componente EJS',
  })
  contenido: string

  @Column({
    type: 'integer',
    comment: 'Número de versión del componente EJS',
  })
  version: number

  @ManyToOne(() => Componente, (componente) => componente.componentesEjsList)
  @JoinColumn({ name: 'id_componente', referencedColumnName: 'id' })
  componente: Componente

  constructor(data: Partial<ComponentesEjs>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || EstadoComponenteEjs.ACTIVO
  }
}
