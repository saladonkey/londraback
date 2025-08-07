import { UtilService } from '../../../common/lib/util.service'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm'
import dotenv from 'dotenv'
import { AuditoriaEntity } from '../../../common/entity/auditoria.entity'
import { ParametroEstado } from '../constant'
import {
  HojaRuta,
  ParticipanteHojaRuta,
} from '../../correspondencia/hojas-ruta/entity'
import { ParticipanteDoc } from '../../correspondencia/documentos/entity'
import { Plantilla } from '../../admin/plantillas/entity'
import {
  Cargo,
  TrayectoriaUsuarioCargo,
  UsuarioCargo,
} from '../../admin/cargos/entity'
import { FirmaAprobDocumento } from '../../correspondencia/aprobaciones-firmas/entity'

dotenv.config()

@Check(UtilService.buildStatusCheck(ParametroEstado))
@Entity({ name: 'parametros', schema: process.env.DB_SCHEMA_PARAMETRICAS })
export class Parametro extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla Parámetro',
  })
  id: string

  @Column({
    length: 50,
    type: 'varchar',
    unique: true,
    comment: 'Código de parámetro',
  })
  codigo: string

  @Column({ length: 50, type: 'varchar', comment: 'Nombre de parámetro' })
  nombre: string

  @Column({ length: 50, type: 'varchar', comment: 'Grupo de parámetro' })
  grupo: string

  @Column({ length: 255, type: 'varchar', comment: 'Descripción de parámetro' })
  descripcion: string

  @OneToMany(() => HojaRuta, (part) => part.paramSolicitante)
  hojaRutaList: HojaRuta[]

  @OneToMany(() => ParticipanteHojaRuta, (part) => part.paramBandeja)
  participantesHR_B: ParticipanteHojaRuta[]

  @OneToMany(() => ParticipanteHojaRuta, (part) => part.paramTipoParticipanteHR)
  participantesHR_TP: ParticipanteHojaRuta[]

  @OneToMany(() => ParticipanteDoc, (part) => part.paramBandeja)
  participacionesDoc_B: ParticipanteDoc[]

  @OneToMany(() => ParticipanteDoc, (part) => part.paramTipoParticipacionDoc)
  participacionesDoc_TP: ParticipanteDoc[]

  @OneToMany(() => Plantilla, (plantilla) => plantilla.paramTipoPlantilla)
  plantillas_TP: Plantilla[]

  @OneToMany(() => Plantilla, (plantilla) => plantilla.paramValidezLegal)
  plantillas_VL: Plantilla[]

  @OneToMany(() => UsuarioCargo, (uCargo) => uCargo.paramTipoAsignacion)
  usuarioCargoList: UsuarioCargo[]

  @OneToMany(() => TrayectoriaUsuarioCargo, (huC) => huC.paramTipoAsignacion)
  historicoUsuarioCargoList: TrayectoriaUsuarioCargo[]

  @OneToMany(() => Cargo, (cargo) => cargo.paramTipoCargo)
  cargoList: Cargo[]

  @OneToMany(() => FirmaAprobDocumento, (fAprob) => fAprob.paramValidezLegal)
  firmaAprobDocumentoList_VL: FirmaAprobDocumento[]

  constructor(data?: Partial<Parametro>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || ParametroEstado.ACTIVO
  }
}
