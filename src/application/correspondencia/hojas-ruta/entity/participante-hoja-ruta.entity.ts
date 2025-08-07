import dotenv from 'dotenv'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { UtilService } from '../../../../common/lib/util.service'
import { Usuario } from '../../../../core/usuario/entity/usuario.entity'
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
import { EstadoParticipanteHojaRuta } from '../constant'
import { HojaRuta } from './hoja-ruta.entity'
import {
  ParamBandeja,
  ParamTipoParticipanteHR,
} from '../../../../common/constants/parametro.enum'
import { Parametro } from '../../../parametricas/entity'
import { ParticipanteDerivacionJSON, TareasHojaRutaType } from '../types'
import { Cargo } from '../../../admin/cargos/entity'
import { Ventanilla } from '../../../admin/ventanillas/entity'
import { GestorCorrespondencia } from '../../../admin/gestores-correspondencia/entity'
import { Entidad } from '../../../admin/entidades/entity'
import { EtiquetaParticipanteHR } from '../../etiquetas/entity'

dotenv.config()

@Check(UtilService.buildStatusCheck(EstadoParticipanteHojaRuta))
@Entity({
  name: 'participantes_hojas_ruta',
  schema: process.env.DB_SCHEMA_HOJAS_RUTA,
})
@Unique('uk_participante_usuario_hoja_ruta', [
  'tipoParticipante',
  'idTipoParticipante',
  'idHojaRuta',
  'idUsuario',
])
export class ParticipanteHojaRuta extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla ParticipanteHojaRuta',
  })
  id: string

  @Column({
    type: 'varchar',
    length: 50,
    name: 'param_tipo_participante_hr',
    nullable: false,
    comment: `Tipo de participante (${ParamTipoParticipanteHR.toString()})`,
  })
  @Check(
    UtilService.buildCheck(
      'param_tipo_participante_hr',
      ParamTipoParticipanteHR
    )
  )
  tipoParticipante: ParamTipoParticipanteHR

  @Column({
    type: 'bigint',
    name: 'id_tipo_participante',
    nullable: false,
    comment: `ID del tipo de participante`,
  })
  idTipoParticipante: string

  @Column({
    type: 'boolean',
    name: 'participante_interino',
    nullable: true,
    comment: `Indica si el participante tiene cargo interino o no`,
  })
  participanteInterino?: boolean | null

  @Column({
    type: 'boolean',
    name: 'esta_conmigo',
    nullable: false,
    comment: 'Indica si la hoja de ruta se encuentra con el participante',
  })
  estaConmigo: boolean

  @Column({
    name: 'param_bandeja',
    length: 50,
    type: 'varchar',
    comment: `Bandeja en la que se encuentra la hoja de ruta (${ParamBandeja.toString()})`,
  })
  @Check(UtilService.buildCheck('param_bandeja', ParamBandeja))
  bandeja: ParamBandeja

  @Column({
    type: 'bigint',
    name: 'id_hoja_ruta',
    nullable: false,
    comment: 'Clave foránea de la tabla HojaRuta',
  })
  idHojaRuta: string

  @Column({
    type: 'jsonb',
    name: 'tareas_hoja_ruta',
    nullable: true,
    comment: 'Tareas del participante en la hoja de ruta',
  })
  tareasHojaRuta: TareasHojaRutaType | null

  @Column({
    type: 'jsonb',
    name: 'derivado_por',
    nullable: true,
    comment: 'Datos del usuario que derivó la hoja de ruta',
  })
  derivadoPor: ParticipanteDerivacionJSON

  @Column({
    type: 'jsonb',
    name: 'derivado_a',
    nullable: true,
    comment: 'Datos del usuario al que se derivó la hoja de ruta',
  })
  derivadoA: ParticipanteDerivacionJSON

  @Column({
    type: 'boolean',
    name: 'participe_en_hoja_ruta',
    default: false,
    nullable: false,
    comment:
      'Indica si el participante tuvo o formo parte de una revisión de documento en la hoja de ruta',
  })
  participeEnHojaRuta: boolean

  @Column({
    name: 'documentos_en_los_que_participe',
    type: 'jsonb',
    nullable: true,
    comment:
      'Documentos revisados por el participante dentro de la hoja de ruta',
  })
  documentosEnLosQueParticipe: string[] | null

  @Column({
    type: 'bigint',
    name: 'id_usuario',
    nullable: true,
    comment:
      'ID del usuario participante (solo si el tipoParticipante representa a un usuario)',
  })
  idUsuario: string | null

  @Column({
    type: 'boolean',
    name: 'derivacion_automatica_configurada',
    default: false,
    comment:
      'Indica si el participante tiene configurada la derivación automática',
  })
  derivacionAutomaticaConfigurada: boolean

  @ManyToOne(() => HojaRuta, (hojaRuta) => hojaRuta.participantes, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'id_hoja_ruta', referencedColumnName: 'id' })
  hojaRuta: HojaRuta

  @ManyToOne(() => Usuario, (usuario) => usuario.participanteHojaRutaList)
  @JoinColumn({ name: 'id_usuario', referencedColumnName: 'id' })
  usuario: Usuario

  @ManyToOne(() => Parametro, (param) => param.participantesHR_B)
  @JoinColumn({ name: 'param_bandeja', referencedColumnName: 'codigo' })
  paramBandeja: Parametro

  @ManyToOne(() => Parametro, (param) => param.participantesHR_TP)
  @JoinColumn({
    name: 'param_tipo_participante_hr',
    referencedColumnName: 'codigo',
  })
  paramTipoParticipanteHR: Parametro

  @OneToMany(
    () => EtiquetaParticipanteHR,
    (etiquetaParticipanteHR) => etiquetaParticipanteHR.participanteHR
  )
  etiquetaParticipanteHRList: EtiquetaParticipanteHR[]

  participanteTipoUsuario: Usuario | null

  participanteTipoVentanilla: Ventanilla | null

  participanteTipoCargo: Cargo | null

  participanteTipoGestorCorrespondencia: GestorCorrespondencia | null

  participanteTipoEntidad: Entidad | null

  constructor(data?: Partial<ParticipanteHojaRuta>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = EstadoParticipanteHojaRuta.ACTIVO
  }
}
