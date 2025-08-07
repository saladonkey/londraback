import {
  ViewEntity,
  ViewColumn,
  DataSource,
  ManyToOne,
  JoinColumn,
  PrimaryColumn,
} from 'typeorm'
import dotenv from 'dotenv'
import { OrganismoRegional } from './organismo-regional.entity'
import { Organismo } from './organismo.entity'

dotenv.config()

@ViewEntity({
  name: 'view_organismos_regionales',
  schema: process.env.DB_SCHEMA_ADMINISTRACION,
  expression: (dataSource: DataSource) =>
    dataSource
      .getRepository(OrganismoRegional)
      .createQueryBuilder('organismoRegional')
      .innerJoin('organismoRegional.regional', 'regional')
      .innerJoin('organismoRegional.organismo', 'organismo')
      .select('organismoRegional.id', 'id')
      .addSelect('organismoRegional.idRegional', 'id_regional')
      .addSelect('regional.nombre', 'nombre_regional')
      .addSelect('regional.sigla', 'sigla_regional')
      .addSelect('regional.color', 'color_regional')
      .addSelect('organismoRegional.idOrganismo', 'id_organismo')
      .addSelect('organismo.nombre', 'nombre_organismo')
      .where("organismoRegional.estado = 'ACTIVO'")
      .andWhere("regional.estado = 'ACTIVO'")
      .andWhere("organismo.estado = 'ACTIVO'"),
})
export class ViewOrganismoRegional {
  @ViewColumn({
    name: 'id',
  })
  @PrimaryColumn()
  id: string

  @ViewColumn({
    name: 'id_organismo',
  })
  idOrganismo: string

  @ViewColumn({
    name: 'id_regional',
  })
  idRegional: string

  @ViewColumn({
    name: 'nombre_regional',
  })
  nombreRegional: string

  @ViewColumn({
    name: 'sigla_regional',
  })
  siglaRegional: string

  @ViewColumn({
    name: 'color_regional',
  })
  colorRegional: string

  @ManyToOne(() => Organismo, (organismo) => organismo.viewOrganismoRegional)
  @JoinColumn({ name: 'id_organismo', referencedColumnName: 'id' })
  organismo: Organismo
}
