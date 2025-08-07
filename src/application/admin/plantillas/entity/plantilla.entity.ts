import { UtilService } from '../../../../common/lib/util.service'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { ConfigPaginaJSON, EstadoPlantilla } from '../constant'
import dotenv from 'dotenv'
import { ComponentePlantilla } from './componente_plantilla.entity'
import { PlantillaDocumento } from '../../../correspondencia/documentos/entity'
import {
  ParamTipoPlantilla,
  ParamValidezLegal,
} from '../../../../common/constants/parametro.enum'
import { Parametro } from '../../../parametricas/entity'
dotenv.config()

@Unique(['sigla', 'version'])
@Check(UtilService.buildStatusCheck(EstadoPlantilla))
@Entity({
  name: 'plantillas',
  schema: process.env.DB_SCHEMA_ADMINISTRACION,
})
export class Plantilla extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla Plantilla',
  })
  id: string

  @Column({
    name: 'param_tipo_plantilla',
    length: 50,
    type: 'varchar',
    comment: 'Tipo de plantilla',
  })
  @Check(UtilService.buildCheck('param_tipo_plantilla', ParamTipoPlantilla))
  tipoPlantilla: ParamTipoPlantilla

  @Column({
    length: 75,
    type: 'varchar',
    unique: true,
    comment: 'Nombre de la plantilla',
  })
  nombre: string

  @Column({
    length: 15,
    type: 'varchar',
    unique: true,
    comment: 'Abreviatura de la plantilla',
  })
  sigla: string

  @Column({
    type: 'integer',
    comment: 'Versión de la plantilla',
    default: 1,
  })
  version: number

  @Column({
    name: 'param_validez_legal',
    length: 50,
    type: 'varchar',
    comment: `Tipo de validez legal (${ParamValidezLegal.toString()})`,
    default: ParamValidezLegal.CIUDADANIA_DIGITAL,
  })
  @Check(UtilService.buildCheck('param_validez_legal', ParamValidezLegal))
  validezLegal: ParamValidezLegal

  @Column({
    name: 'multiples_para',
    type: 'boolean',
    comment: 'Indica si esta plantilla puede tener multiples usuarios para',
    default: true,
  })
  multiplesPara: boolean

  @Column({
    name: 'hash_datos_plantilla',
    type: 'text',
    unique: true,
    comment: 'Hash de la plantilla con componentes para mantener una versión',
  })
  hashDatosPlantilla: string

  @Column({
    name: 'config_pagina',
    type: 'jsonb',
    nullable: true,
    comment: 'Parámetros de impresión de la página para el formato PDF',
  })
  configPagina: ConfigPaginaJSON | null

  @OneToMany(
    () => ComponentePlantilla,
    (componentePlantilla) => componentePlantilla.plantilla,
    {
      cascade: true,
      onDelete: 'CASCADE',
      createForeignKeyConstraints: false,
    }
  )
  componentePlantillaList: ComponentePlantilla[]

  @OneToMany(() => PlantillaDocumento, (documento) => documento.plantilla)
  documentos: PlantillaDocumento[]

  @ManyToOne(() => Parametro, (param) => param.plantillas_TP)
  @JoinColumn({ name: 'param_tipo_plantilla', referencedColumnName: 'codigo' })
  paramTipoPlantilla: Parametro

  @ManyToOne(() => Parametro, (param) => param.plantillas_VL)
  @JoinColumn({ name: 'param_validez_legal', referencedColumnName: 'codigo' })
  paramValidezLegal: Parametro

  constructor(data?: Partial<Plantilla>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || EstadoPlantilla.BORRADOR
  }
}
