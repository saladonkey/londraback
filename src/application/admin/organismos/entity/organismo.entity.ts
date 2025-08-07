import { UtilService } from '../../../../common/lib/util.service'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  Tree,
  TreeChildren,
  TreeParent,
} from 'typeorm'
import dotenv from 'dotenv'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { OrganismoEstado } from '../constant'

import { OrganismoRegional } from './organismo-regional.entity'
import { Cargo } from '../../cargos/entity'
import { Ventanilla } from '../../ventanillas/entity'
import { TrayectoriaComisionUsuario } from './trayectoria-comision-usuario.entity'
import { ComisionUsuario } from './comision-usuario.entity'
import { ViewOrganismoRegional } from './view-organismo-regional.entity'
import { Documento } from '../../../correspondencia/documentos/entity'
import { HojaRuta } from '../../../correspondencia/hojas-ruta/entity'
import { LONGITUD_MAXIMA_NOMBRE_ENTIDAD_ORGANISMO } from '../../../../common/constants'
import { AccesoDocumento, AccesoHojaRuta } from '../../../compartidos/entity'

dotenv.config()

@Check(UtilService.buildStatusCheck(OrganismoEstado))
@Entity({ name: 'organismos', schema: process.env.DB_SCHEMA_ADMINISTRACION })
@Tree('materialized-path')
export class Organismo extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla Organismo',
  })
  id: string

  @Column({
    length: LONGITUD_MAXIMA_NOMBRE_ENTIDAD_ORGANISMO,
    type: 'varchar',
    comment: 'Nombre del organismo',
  })
  nombre: string

  @Column({
    length: 15,
    type: 'varchar',
    comment: 'Sigla del organismo',
  })
  sigla: string

  @Column({
    name: 'id_organismo_padre',
    type: 'bigint',
    nullable: true,
    comment: 'Clave foranea que referencia la tabla de organismos',
  })
  idOrganismoPadre: string | null

  mpath: string

  @TreeChildren()
  dependencias: Organismo[]

  @TreeParent()
  padre: Organismo

  @OneToOne(
    () => OrganismoRegional,
    (organismoRegional) => organismoRegional.organismo
  )
  organismoRegional: OrganismoRegional

  @OneToMany(
    () => ViewOrganismoRegional,
    (viewOrganismoRegional) => viewOrganismoRegional.organismo
  )
  viewOrganismoRegional: ViewOrganismoRegional[]

  @OneToMany(() => Ventanilla, (ventanilla) => ventanilla.organismo)
  ventanilla: Ventanilla[]

  @OneToMany(
    () => ComisionUsuario,
    (comisionUsuario) => comisionUsuario.organismo
  )
  comisiones: ComisionUsuario[]

  @OneToMany(
    () => TrayectoriaComisionUsuario,
    (usuarioCargo) => usuarioCargo.organismo
  )
  historicoComisionUsuario: TrayectoriaComisionUsuario[]

  @OneToMany(() => Cargo, (cargo) => cargo.organismo)
  cargos: Cargo[]

  @OneToMany(() => Documento, (documento) => documento.organismo)
  documentoList: Documento[]

  @OneToMany(() => HojaRuta, (hojaRuta) => hojaRuta.organismo)
  hojaRutaList: HojaRuta[]

  @OneToMany(() => AccesoDocumento, (accesoDoc) => accesoDoc.organismo)
  accesoDocumentoList: AccesoDocumento[]

  @OneToMany(() => AccesoHojaRuta, (accesoHR) => accesoHR.organismo)
  accesoHojaRutaList: AccesoHojaRuta[]

  constructor(data?: Partial<Organismo>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || OrganismoEstado.ACTIVO
  }
}
