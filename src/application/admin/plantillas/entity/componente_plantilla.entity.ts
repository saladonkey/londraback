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
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { ConfigComponenteJSON, EstadoComponentePlantilla } from '../constant'
import dotenv from 'dotenv'
import { Componente } from './componente.entity'
import { Plantilla } from './plantilla.entity'
dotenv.config()

@Check(UtilService.buildStatusCheck(EstadoComponentePlantilla))
@Entity({
  name: 'componentes_plantillas',
  schema: process.env.DB_SCHEMA_ADMINISTRACION,
})
export class ComponentePlantilla extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla ComponentePlantilla',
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
    name: 'id_plantilla',
    type: 'bigint',
    nullable: false,
    comment: 'Clave foranea que referencia la tabla Plantilla',
  })
  idPlantilla: string

  @Column({
    type: 'integer',
    nullable: false,
    comment: 'Posición del componente dentro de la plantilla [0, 1, 2, ...]',
  })
  posicion: number

  @Column({
    type: 'jsonb',
    nullable: false,
    comment: 'Parámetros de configuración del componente',
    default: {},
  })
  config: ConfigComponenteJSON

  @ManyToOne(
    () => Componente,
    (componente) => componente.componentePlantillaList
  )
  @JoinColumn({ name: 'id_componente', referencedColumnName: 'id' })
  componente: Componente

  @ManyToOne(
    () => Plantilla,
    (plantilla) => plantilla.componentePlantillaList,
    {
      onDelete: 'CASCADE',
    }
  )
  @JoinColumn({
    name: 'id_plantilla',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_componente_plantilla_id_plantilla',
  })
  plantilla: Plantilla

  constructor(data?: Partial<ComponentePlantilla>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || EstadoComponentePlantilla.ACTIVO
  }
}
