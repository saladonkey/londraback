import { UtilService } from '../../../common/lib/util.service'
import {
  BeforeInsert,
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm'
import { EstadoAccesoHojaRuta } from '../constant'
import { AuditoriaEntity } from '../../../common/entity/auditoria.entity'
import { Usuario } from '../../../core/usuario/entity/usuario.entity'
import { HojaRuta } from '../../correspondencia/hojas-ruta/entity'
import { Organismo } from '../../admin/organismos/entity'

@Check(UtilService.buildStatusCheck(EstadoAccesoHojaRuta))
@Entity({
  name: 'accesos_hojas_ruta',
  schema: process.env.DB_SCHEMA_HOJAS_RUTA,
})
@Unique('uk_usuario_hoja_ruta', ['idUsuario', 'idHojaRuta'])
export class AccesoHojaRuta extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla AccesoHojaRuta',
    primaryKeyConstraintName: 'PK_id_accesos_hojas_ruta',
  })
  id: string

  @Column({
    type: 'bigint',
    name: 'id_hoja_ruta',
    nullable: false,
    comment: 'Id de la hoja de ruta para el que se configuran los accesos',
  })
  idHojaRuta: string

  @Column({
    type: 'bigint',
    name: 'id_usuario',
    nullable: true,
    comment: 'Usuario que tiene acceso a la hoja de ruta',
  })
  idUsuario: string | null

  @Column({
    type: 'bigint',
    name: 'id_organismo',
    nullable: true,
    comment: 'Organismo que tiene acceso a la hoja de ruta',
  })
  idOrganismo: string | null

  @Column({
    type: 'boolean',
    name: 'compartido_por_admin',
    default: false,
    comment: 'Indica si la hoja de ruta fué compartida por el admin',
  })
  compartidoPorAdmin: boolean

  @Column({
    type: 'boolean',
    name: 'compartido_por_otro_usuario',
    default: false,
    comment: 'Indica si la hoja de ruta fué compartida por otro usuario',
  })
  compartidoPorOtroUsuario: boolean

  @Column({
    type: 'boolean',
    name: 'por_derivacion',
    default: false,
    comment:
      'Indica si se tiene acceso a esta hoja de ruta porque se le ha derivado',
  })
  porDerivacion: boolean

  @Column({
    name: 'fecha_expiracion',
    type: 'timestamp without time zone',
    comment: 'Fecha en la que expirará el acceso a la hoja de ruta',
    nullable: true,
  })
  fechaExpiracion: Date | null

  @ManyToOne(() => Usuario, (usuario) => usuario.accesoDocumentoList)
  @JoinColumn({
    name: 'id_usuario',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_id_usuario',
  })
  usuario: Usuario

  @ManyToOne(() => HojaRuta, (hojaRuta) => hojaRuta.accesoHojaRutaList)
  @JoinColumn({
    name: 'id_hoja_ruta',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_id_hoja_ruta',
  })
  hojaRuta: HojaRuta

  @ManyToOne(() => Organismo, (organismo) => organismo.accesoHojaRutaList)
  @JoinColumn({
    name: 'id_organismo',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_id_organismo',
  })
  organismo: Organismo

  constructor(data?: Partial<AccesoHojaRuta>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = EstadoAccesoHojaRuta.ACTIVO
  }
}
