import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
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
  Tree,
  TreeChildren,
  TreeParent,
} from 'typeorm'
import { EstadoEtiqueta } from '../constant'
import { EtiquetaParticipanteHR } from './etiqueta-participante-hr.entity'
import { Usuario } from '../../../../core/usuario/entity/usuario.entity'
import { Rol } from '../../../../core/authorization/entity/rol.entity'

@Check(UtilService.buildStatusCheck(EstadoEtiqueta))
@Entity({
  name: 'etiquetas',
  schema: process.env.DB_SCHEMA_HOJAS_RUTA,
})
@Tree('materialized-path')
export class Etiqueta extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla Etiqueta',
  })
  id: string

  @Column({
    length: 255,
    type: 'varchar',
    comment: 'Nombre de la etiqueta',
  })
  nombre: string

  @Column({
    length: 9,
    type: 'varchar',
    comment: 'Color de la etiqueta (valor hexadecimal)',
  })
  color: string

  @Column({
    type: 'bigint',
    name: 'id_usuario',
    nullable: false,
    comment: 'Clave foranea de la tabla Usuario',
  })
  idUsuario: string

  @Column({
    type: 'bigint',
    name: 'id_rol',
    nullable: false,
    comment: 'Clave foranea de la tabla Rol',
  })
  idRol: string

  @Column({
    name: 'id_etiqueta_padre',
    type: 'bigint',
    nullable: true,
    comment: 'Id de la etiqueta padre correspondiente a esta etiqueta',
  })
  idEtiquetaPadre: string | null

  mpath: string

  @ManyToOne(() => Usuario, (usuario) => usuario.etiquetaList)
  @JoinColumn({ name: 'id_usuario', referencedColumnName: 'id' })
  usuario: Usuario

  @ManyToOne(() => Rol, (rol) => rol.etiquetaList)
  @JoinColumn({ name: 'id_rol', referencedColumnName: 'id' })
  rol: Rol

  @TreeParent()
  @JoinColumn({ name: 'id_etiqueta_padre' })
  padre: Etiqueta | null

  @TreeChildren()
  hijos?: Etiqueta[]

  @OneToMany(() => EtiquetaParticipanteHR, (etiqPartHR) => etiqPartHR.etiqueta)
  etiquetaParticipanteHRList: EtiquetaParticipanteHR[]

  constructor(data?: Partial<Etiqueta>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = EstadoEtiqueta.ACTIVO
  }
}
