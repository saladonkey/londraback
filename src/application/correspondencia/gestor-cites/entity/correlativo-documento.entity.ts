import { config } from 'dotenv'
import { EstadoCorrelativoDocumento } from '../constant'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { UtilService } from '../../../../common/lib/util.service'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm'

config()

@Entity({
  name: 'correlativos_documentos',
  schema: process.env.DB_SCHEMA_DOCUMENTOS,
})
@Check(UtilService.buildStatusCheck(EstadoCorrelativoDocumento))
@Index('IDX_gestion_plantilla_regional_correlativos_documentos', [
  'gestion',
  'siglaPlantilla',
  'siglaRegional',
])
export class CorrelativoDocumento extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla Correlativo',
  })
  id: string

  @Column({
    type: 'integer',
    name: 'gestion',
    nullable: false,
    comment: 'Gestión del correlativo generado Ej. 2023',
  })
  gestion: number

  @Column({
    type: 'integer',
    name: 'correlativo',
    nullable: false,
    comment: 'Correlativo generado',
  })
  correlativo: number

  @Index('IDX_sigla_organismo_correlativos_documentos')
  @Column({
    type: 'varchar',
    name: 'sigla_organismo',
    nullable: true,
    comment: 'Sigla del organismo',
  })
  siglaOrganismo: string

  @Column({
    type: 'varchar',
    name: 'sigla_plantilla',
    nullable: false,
    comment: 'Sigla de la plantilla',
  })
  siglaPlantilla: string

  @Column({
    type: 'varchar',
    name: 'sigla_regional',
    nullable: true,
    comment: 'Sigla de la regional',
  })
  siglaRegional: string

  constructor(data?: Partial<CorrelativoDocumento>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || EstadoCorrelativoDocumento.ACTIVO
  }
}
