import dotenv from 'dotenv'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { DatosPlantillaDocumentoDto } from '../dto'
import { EstadoPlantillaDocumento } from '../constant'
import { UtilService } from '../../../../common/lib/util.service'
import { Documento } from './documento.entity'
import { Plantilla } from '../../../admin/plantillas/entity'

dotenv.config()

@Unique(['idPlantilla', 'version'])
@Check(UtilService.buildStatusCheck(EstadoPlantillaDocumento))
@Entity({
  name: 'datos_plantilla_documento',
  schema: process.env.DB_SCHEMA_DOCUMENTOS,
})
export class PlantillaDocumento extends AuditoriaEntity {
  @PrimaryGeneratedColumn({ type: 'bigint', name: 'id' })
  id: string

  @Column({
    name: 'datos_plantilla',
    type: 'jsonb',
    comment:
      'Datos y componentes con el que nació el documento a partir de una plantilla.',
  })
  datosPlantilla: DatosPlantillaDocumentoDto

  @Column({
    name: 'id_plantilla',
    type: 'bigint',
    nullable: false,
    comment: 'ID de la plantilla original con la que se genero el documento.',
  })
  idPlantilla: string

  @Column({
    name: 'hash_datos_plantilla',
    type: 'text',
    nullable: false,
    comment: 'Hash de los datos de la plantilla para mantener una versión.',
  })
  hashDatosPlantilla: string

  @Column({
    name: 'version',
    type: 'integer',
    nullable: false,
    comment: 'Número de versión de la plantilla.',
  })
  version: number

  @OneToOne(() => Documento, (documento) => documento.plantillaDoc, {
    onDelete: 'CASCADE',
  })
  documento: Documento

  @ManyToOne(() => Plantilla, (plantilla) => plantilla.documentos)
  @JoinColumn({ name: 'id_plantilla', referencedColumnName: 'id' })
  plantilla: Plantilla

  constructor(data?: Partial<PlantillaDocumento>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || EstadoPlantillaDocumento.ACTIVO
  }
}
