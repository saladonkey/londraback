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
import dotenv from 'dotenv'
import { AuditoriaEntity } from '../../../../common/entity/auditoria.entity'
import { VentanillaEstado, TipoVentanilla } from '../constant'
import { Organismo } from '../../organismos/entity'
import { Regional } from '../../regionales/entity'
import { UsuarioVentanilla } from '../../usuarios-internos/entity'

dotenv.config()

@Check(UtilService.buildStatusCheck(VentanillaEstado))
@Entity({
  name: 'ventanillas',
  schema: process.env.DB_SCHEMA_ADMINISTRACION,
})
@Unique(['nombre', 'idRegional', 'idOrganismo'])
export class Ventanilla extends AuditoriaEntity {
  @PrimaryGeneratedColumn({
    type: 'bigint',
    name: 'id',
    comment: 'Clave primaria de la tabla Ventanilla',
  })
  id: string

  @Column({
    length: 50,
    type: 'varchar',
    comment: 'Nombre de la ventanilla',
  })
  nombre: string

  @Column({
    length: 50,
    type: 'varchar',
    comment: 'Dirección de la ventanilla',
  })
  direccion: string

  @Column({
    name: 'tipo_atencion',
    length: 15,
    type: 'varchar',
    default: TipoVentanilla.FISICA,
    comment: `Tipo de atención (${TipoVentanilla.toString()})`,
  })
  tipo: string

  @Column({
    type: 'bigint',
    name: 'id_organismo',
    nullable: true,
    comment: 'Clave foranea de la unidad organizacional',
  })
  idOrganismo: string

  @Column({
    name: 'id_regional',
    type: 'bigint',
    nullable: true, // Si es de tipo DIGITAL, este valor será null
    comment: 'Clave foranea que referencia la tabla de Regionales',
  })
  idRegional: string | null

  @ManyToOne(() => Regional, (regional) => regional.ventanillaList, {
    nullable: false,
  })
  @JoinColumn({
    name: 'id_regional',
    referencedColumnName: 'id',
  })
  regional: Regional

  @ManyToOne(() => Organismo, (organismo) => organismo.ventanilla, {
    nullable: false,
  })
  @JoinColumn({
    name: 'id_organismo',
    referencedColumnName: 'id',
  })
  organismo: Organismo

  @OneToMany(
    () => UsuarioVentanilla,
    (usuarioVentanilla) => usuarioVentanilla.ventanilla
  )
  usuariosVentanilla: UsuarioVentanilla[]

  constructor(data?: Partial<Ventanilla>) {
    super(data)
  }

  @BeforeInsert()
  insertarEstado() {
    this.estado = this.estado || VentanillaEstado.ACTIVO
  }
}
