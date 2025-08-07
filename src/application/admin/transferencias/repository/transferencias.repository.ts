import { Injectable } from '@nestjs/common'
import { IdRolEnum } from '../../../../core/authorization/rol.enum'
import { Usuario } from '../../../../core/usuario/entity/usuario.entity'
import { DataSource } from 'typeorm'
import { UsuarioCargoEstado } from '../../cargos/constant'

@Injectable()
export class TransferenciasRepository {
  constructor(private dataSource: DataSource) {}

  async infoFuncionario(idUsuario: string) {
    const query = this.dataSource
      .getRepository(Usuario)
      .createQueryBuilder('usuario')
      .innerJoinAndSelect('usuario.persona', 'persona')
      .innerJoinAndSelect(
        'usuario.usuarioRol',
        'usuarioRol',
        '(usuarioRol.idRol = :idRol)'
      )
      .innerJoinAndSelect(
        'usuario.usuarioCargo',
        'usuarioCargo',
        'usuarioCargo.estado IN (:...estadoUsuarioCargo)',
        {
          estadoUsuarioCargo: [
            UsuarioCargoEstado.ACTIVO,
            UsuarioCargoEstado.AUSENTE,
          ],
        }
      )
      .innerJoinAndSelect('usuarioCargo.cargo', 'cargo')
      .innerJoinAndSelect('cargo.organismo', 'organismo')
      .innerJoinAndSelect('organismo.organismoRegional', 'organismoRegional')
      .innerJoinAndSelect('organismoRegional.regional', 'regional')
      .select([
        'usuario.id',
        'usuario.estado',
        'persona.id',
        'persona.estado',
        'usuarioRol.idRol',
        'usuarioRol.estado',
        'usuarioCargo.id',
        'usuarioCargo.idCargo',
        'usuarioCargo.tipoAsignacion',
        'usuarioCargo.estado',
        'cargo.id',
        'cargo.nombre',
        'cargo.estado',
        'organismo.id',
        'organismo.estado',
        'organismoRegional.id',
        'organismoRegional.estado',
        'regional.id',
        'regional.estado',
      ])
      .where('(usuario.id = :idUsuario)')
      .setParameter('idUsuario', idUsuario)
      .setParameter('idRol', IdRolEnum.FUNCIONARIO)

    return await query.getOne()
  }
}
