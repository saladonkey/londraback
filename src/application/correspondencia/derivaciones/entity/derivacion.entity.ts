import dotevn from 'dotenv'
import { UtilService } from '../../../../common/lib/util.service'
import {
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Tree,
  TreeChildren,
  TreeParent,
} from 'typeorm'
import { EstadoDerivacion } from '../constant'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { Usuario } from '../../../../core/usuario/entity/usuario.entity'
import { HojaRutaDocumento } from '../../hojas-ruta/entity'
import { Documento } from '../../documentos/entity'
import { HojaRuta } from '../../hojas-ruta/entity'
import { AgrupacionHojaRuta } from '../../hojas-ruta/entity'
import {
  ParamPrioridadDerivacion,
  ParamTipoParticipanteHR,
} from '../../../../common/constants/parametro.enum'
import { Parametro } from '../../../parametricas/entity'
import { Cargo } from '../../../admin/cargos/entity'
import { Ventanilla } from '../../../admin/ventanillas/entity'
import { GestorCorrespondencia } from '../../../admin/gestores-correspondencia/entity'
import { Entidad } from '../../../admin/entidades/entity'

dotevn.config()

@Check(UtilService.buildStatusCheck(EstadoDerivacion))
@Entity({
  name: 'derivaciones',
  schema: process.env.DB_SCHEMA_HOJAS_RUTA,
})
@Tree('materialized-path')
export class Derivacion extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla Derivacion',
  })
  id: string

  @Column({
    type: 'varchar',
    name: 'proveido',
    nullable: false,
    comment: 'Proveído para su atención',
  })
  proveido: string

  @Column({
    type: 'timestamp without time zone',
    name: 'tiempo_estimado_atencion',
    nullable: true,
    comment: 'Tiempo estimado de atención',
  })
  tiempoEstimadoAtencion: Date | null

  @Column({
    type: 'varchar',
    length: 50,
    name: 'param_prioridad',
    nullable: true,
    comment: `Tipo de prioridad (${ParamPrioridadDerivacion.toString()})`,
  })
  @Check(UtilService.buildCheck('param_prioridad', ParamPrioridadDerivacion))
  prioridad: ParamPrioridadDerivacion | null

  @Column({
    name: 'fecha_atencion',
    type: 'timestamp without time zone',
    nullable: true,
    comment: 'Fecha en la que se atendió la derivación',
  })
  fechaAtencion: Date | null

  @Column({
    type: 'bigint',
    name: 'id_usuario_atencion',
    nullable: true,
    comment: 'ID del usuario que atendió esta derivación',
  })
  idUsuarioAtencion: string | null

  @Column({
    type: 'bigint',
    name: 'id_hoja_ruta',
    comment: 'Clave foránea de la tabla HojaRuta',
  })
  idHojaRuta: string

  @Column({
    type: 'bigint',
    name: 'id_documento_principal',
    comment: 'Clave foránea de la tabla Documento',
  })
  idDocumentoPrincipal: string

  mpath: string

  @TreeChildren()
  hijos: Derivacion[]

  @TreeParent()
  rutaPadre: Derivacion | null

  @Column({
    type: 'varchar',
    length: 50,
    name: 'param_tipo_participante_hr',
    nullable: false,
    comment: `Tipo de participante (${ParamTipoParticipanteHR.toString()}) al que se le derivó la hoja de ruta`,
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
    comment: `ID del tipo de participante al que se le derivó la hoja de ruta`,
  })
  idTipoParticipante: string

  @Column({
    type: 'boolean',
    name: 'participante_interino',
    nullable: true,
    comment: `Indica si el participante al que se le derivó la hoja de ruta tiene cargo interino o no`,
  })
  participanteInterino?: boolean | null

  @ManyToOne(() => Documento, (documento) => documento.derivaciones, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'id_documento_principal', referencedColumnName: 'id' })
  documentoPrincipal: Documento

  @ManyToOne(() => HojaRuta, (hojaRuta) => hojaRuta.derivaciones, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'id_hoja_ruta', referencedColumnName: 'id' })
  hojaRuta: HojaRuta

  @ManyToOne(() => Usuario, (usuario) => usuario.derivaciones)
  @JoinColumn({ name: 'id_usuario_atencion', referencedColumnName: 'id' })
  usuarioAtencion: Usuario

  @OneToMany(() => HojaRutaDocumento, (hojaRutaDoc) => hojaRutaDoc.derivacion)
  hojaRutaDocList: HojaRutaDocumento[]

  @OneToMany(() => AgrupacionHojaRuta, (agrupacion) => agrupacion.derivacion)
  agrupacionHRList: AgrupacionHojaRuta[]

  @ManyToOne(() => Parametro, (param) => param.participantesHR_TP)
  @JoinColumn({
    name: 'param_tipo_participante_hr',
    referencedColumnName: 'codigo',
  })
  paramTipoParticipanteHR: Parametro

  @ManyToOne(() => Parametro, (param) => param.participantesHR_TP)
  @JoinColumn({
    name: 'param_prioridad',
    referencedColumnName: 'codigo',
  })
  paramPrioridad: Parametro | null

  participanteTipoUsuario: Usuario | null

  participanteTipoVentanilla: Ventanilla | null

  participanteTipoCargo: Cargo | null

  participanteTipoGestorCorrespondencia: GestorCorrespondencia | null

  participanteTipoEntidad: Entidad | null

  constructor(data?: Partial<Derivacion>) {
    super(data)
  }
}
