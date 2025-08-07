import {
  ViewEntity,
  ViewColumn,
  DataSource,
  ManyToOne,
  JoinColumn,
  PrimaryColumn,
} from 'typeorm'
import { UsuarioCargo } from './usuario-cargo.entity'
import dotenv from 'dotenv'
import { Cargo } from './cargo.entity'
import { ParamTipoCargo } from '../../../../common/constants/parametro.enum'
import { ParamTipoAsignacionCargo } from '../../../../common/constants/parametro.enum'

dotenv.config()

@ViewEntity({
  name: 'view_usuarios_cargo',
  schema: process.env.DB_SCHEMA_ADMINISTRACION,
  expression: (dataSource: DataSource) =>
    dataSource
      .getRepository(UsuarioCargo)
      .createQueryBuilder('usuarioCargo')
      .innerJoin('usuarioCargo.usuario', 'usuario')
      .innerJoin('usuarioCargo.cargo', 'cargo')
      .innerJoin('usuario.persona', 'persona')
      .select('usuarioCargo.id', 'id')
      .addSelect('usuarioCargo.idUsuario', 'id_usuario')
      .addSelect('persona.primerApellido', 'primer_apellido')
      .addSelect('persona.segundoApellido', 'segundo_apellido')
      .addSelect('persona.nombres', 'nombres')
      .addSelect(
        "CONCAT_WS(' ', persona.primerApellido, persona.segundoApellido, persona.nombres)",
        'nombre_completo'
      )
      .addSelect('usuarioCargo.idCargo', 'id_cargo')
      .addSelect('cargo.nombre', 'nombre_cargo')
      .addSelect('cargo.tipo', 'tipo_cargo')
      .addSelect('usuarioCargo.tipoAsignacion', 'tipo_asignacion')
      .where("usuarioCargo.estado IN ('ACTIVO', 'PENDIENTE', 'AUSENTE')")
      .andWhere("cargo.estado = 'ACTIVO'"),
})
export class ViewUsuarioCargo {
  @ViewColumn({
    name: 'id',
  })
  @PrimaryColumn()
  id: string

  @ViewColumn({
    name: 'id_usuario',
  })
  idUsuario: string

  @ViewColumn({
    name: 'primer_apellido',
  })
  primerApellido: string

  @ViewColumn({
    name: 'segundo_apellido',
  })
  segundoApellido: string

  @ViewColumn({
    name: 'nombres',
  })
  nombres: string

  @ViewColumn({
    name: 'nombre_completo',
  })
  nombreCompleto: string

  @ViewColumn({
    name: 'id_cargo',
  })
  idCargo: string

  @ViewColumn({
    name: 'nombre_cargo',
  })
  nombreCargo: string

  @ViewColumn({
    name: 'tipo_cargo',
  })
  tipoCargo: ParamTipoCargo

  @ViewColumn({
    name: 'tipo_asignacion',
  })
  tipoAsignacion: ParamTipoAsignacionCargo

  @ManyToOne(() => Cargo, (cargo) => cargo.viewUsuarioCargo)
  @JoinColumn({ name: 'id_cargo', referencedColumnName: 'id' })
  cargo: Cargo
}
