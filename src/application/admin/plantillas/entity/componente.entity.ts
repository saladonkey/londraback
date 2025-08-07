import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm'
import { UtilService } from '../../../../common/lib/util.service'
import * as process from 'process'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { DatoJSON, EstadoComponente } from '../constant'
import dotenv from 'dotenv'
import { ComponentePlantilla } from './componente_plantilla.entity'
import { EtiquetaComponente } from '../../../componentes'
import { ComponentesEjs } from './componentes_ejs.entity'
dotenv.config()

@Unique(['etiqueta'])
@Check(UtilService.buildStatusCheck(EstadoComponente))
@Entity({
  name: 'componentes',
  schema: process.env.DB_SCHEMA_ADMINISTRACION,
})
export class Componente extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla',
  })
  id: string

  @Column({
    name: 'etiqueta',
    length: 150,
    type: 'varchar',
    comment: 'Etiqueta del componente',
  })
  etiqueta: EtiquetaComponente

  @Column({
    name: 'nombre',
    length: 150,
    type: 'varchar',
    comment: 'Nombre del componente',
  })
  nombre: string

  @Column({
    name: 'icono',
    length: 150,
    type: 'varchar',
    comment: 'Icono del componente',
  })
  icono: string

  @Column({
    name: 'descripcion',
    length: 255,
    type: 'varchar',
    comment: 'Descripción del componente',
  })
  descripcion: string

  @Column({
    name: 'valor_ejemplo',
    type: 'jsonb',
    comment: 'Valor de ejemplo del componente',
  })
  valorEjemplo: DatoJSON

  @Column({
    name: 'valor_inicial',
    type: 'jsonb',
    comment: 'Valor por defecto del componente',
  })
  valorInicial: DatoJSON

  @Column({
    name: 'config_inicial',
    type: 'jsonb',
    comment: 'Configuración por defecto del componente',
  })
  configInicial: object

  @Column({
    type: 'boolean',
    default: false,
    comment: `Indica si el componente es único en la plantilla`,
  })
  unico: boolean

  @OneToMany(
    () => ComponentePlantilla,
    (componentePlantilla) => componentePlantilla.componente
  )
  componentePlantillaList: ComponentePlantilla[]

  @OneToMany(
    () => ComponentesEjs,
    (componentesEjs) => componentesEjs.componente
  )
  componentesEjsList: ComponentesEjs[]

  constructor(data?: Partial<Componente>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || EstadoComponente.ACTIVO
  }
}
