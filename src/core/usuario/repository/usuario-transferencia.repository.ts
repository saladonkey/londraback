import { Injectable } from '@nestjs/common'
import { IdRolEnum } from '../../authorization/rol.enum'
import { DataSource } from 'typeorm'
import { Usuario } from '../entity/usuario.entity'
import { FiltroListaDestinatariosDto } from '../../../application/admin/transferencias/dto'

@Injectable()
export class UsuarioTransferenciaRepository {
  constructor(private dataSource: DataSource) {}

  async obtenerInfoUsuariosPorRol(idRol: FiltroListaDestinatariosDto) {
    if (idRol.idRolDestinatario === IdRolEnum.FUNCIONARIO) {
      return await this.accesoFuncionario()
    }
    if (idRol.idRolDestinatario === IdRolEnum.GESTOR_CORRESPONDENCIA) {
      return await this.accesoGestorCorrespondencia()
    }
    if (idRol.idRolDestinatario === IdRolEnum.VENTANILLA) {
      return await this.accesoVentanilla()
    }
    return []
  }
  private async accesoFuncionario() {
    const query = this.dataSource
      .getRepository(Usuario)
      .createQueryBuilder('usuario')
      .innerJoinAndSelect(
        'usuario.persona',
        'persona',
        'persona.estado = :estado'
      )
      .innerJoinAndSelect(
        'usuario.usuarioRol',
        'usuarioRol',
        '(usuarioRol.idRol = :idRol AND usuarioRol.estado = :estado)'
      )
      .innerJoinAndSelect('usuarioRol.rol', 'rolUser')
      .innerJoinAndSelect(
        'usuario.usuarioCargo',
        'usuarioCargo',
        'usuarioCargo.estado = :estado'
      )
      .innerJoinAndSelect(
        'usuarioCargo.cargo',
        'cargo',
        'cargo.estado = :estado'
      )
      .innerJoinAndSelect(
        'cargo.organismo',
        'organismo',
        'organismo.estado = :estado'
      )
      .innerJoinAndSelect(
        'organismo.organismoRegional',
        'organismoRegional',
        'organismoRegional.estado = :estado'
      )
      .innerJoinAndSelect(
        'organismoRegional.regional',
        'regional',
        'regional.estado = :estado'
      )
      .select([
        'usuario.id',
        'usuario.estado',
        'persona.id',
        'rolUser.rol',
        'rolUser.nombre',
        'persona.estado',
        'persona.nombres',
        'persona.primerApellido',
        'persona.segundoApellido',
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
      .where('(usuario.estado = :estado)')
      .setParameter('idRol', IdRolEnum.FUNCIONARIO)
      .setParameter('estado', 'ACTIVO')

    return await query.getMany()
  }
  private async accesoGestorCorrespondencia() {
    const query = this.dataSource
      .getRepository(Usuario)
      .createQueryBuilder('usuario')
      .innerJoinAndSelect(
        'usuario.persona',
        'persona',
        'persona.estado = :estado'
      )
      .innerJoinAndSelect(
        'usuario.usuarioRol',
        'usuarioRol',
        '(usuarioRol.idRol = :idRol AND usuarioRol.estado = :estado)'
      )
      .innerJoinAndSelect('usuarioRol.rol', 'rolUser')
      .innerJoinAndSelect(
        'usuario.usuarioGestorList',
        'usuarioGestorList',
        'usuarioGestorList.estado = :estado'
      )
      .innerJoinAndSelect(
        'usuarioGestorList.gestorCorrespondencia',
        'gestorCorrespondencia',
        'gestorCorrespondencia.estado = :estado'
      )
      .innerJoinAndSelect(
        'gestorCorrespondencia.regional',
        'regional',
        'regional.estado = :estado'
      )
      .select([
        'usuario.id',
        'usuario.estado',
        'persona.id',
        'rolUser.rol',
        'rolUser.nombre',
        'persona.estado',
        'persona.nombres',
        'persona.primerApellido',
        'persona.segundoApellido',
        'usuarioRol.idRol',
        'usuarioRol.estado',
        'usuarioGestorList.id',
        'usuarioGestorList.estado',
        'gestorCorrespondencia.id',
        'gestorCorrespondencia.nombre',
        'gestorCorrespondencia.estado',
        'regional.id',
        'regional.estado',
      ])
      .where('(usuario.estado = :estado)')
      .setParameter('idRol', IdRolEnum.GESTOR_CORRESPONDENCIA)
      .setParameter('estado', 'ACTIVO')

    return await query.getMany()
  }
  private async accesoVentanilla() {
    const query = this.dataSource
      .getRepository(Usuario)
      .createQueryBuilder('usuario')
      .innerJoinAndSelect(
        'usuario.persona',
        'persona',
        'persona.estado = :estado'
      )
      .innerJoinAndSelect(
        'usuario.usuarioRol',
        'usuarioRol',
        '(usuarioRol.idRol = :idRol AND usuarioRol.estado = :estado)'
      )
      .innerJoinAndSelect('usuarioRol.rol', 'rolUser')
      .innerJoinAndSelect(
        'usuario.usuarioVentanillaList',
        'usuarioVentanillaList',
        'usuarioVentanillaList.estado = :estado'
      )
      .innerJoinAndSelect(
        'usuarioVentanillaList.ventanilla',
        'ventanilla',
        'ventanilla.estado = :estado'
      )
      .innerJoinAndSelect(
        'ventanilla.regional',
        'regional',
        'regional.estado = :estado'
      )
      .innerJoinAndSelect(
        'ventanilla.organismo',
        'organismo',
        'organismo.estado = :estado'
      )
      .select([
        'usuario.id',
        'usuario.estado',
        'persona.id',
        'persona.estado',
        'usuarioRol.idRol',
        'rolUser.rol',
        'rolUser.nombre',
        'persona.nombres',
        'persona.primerApellido',
        'persona.segundoApellido',
        'usuarioRol.estado',
        'usuarioVentanillaList.id',
        'usuarioVentanillaList.estado',
        'ventanilla.id',
        'ventanilla.nombre',
        'ventanilla.estado',
        'regional.id',
        'regional.estado',
        'organismo.id',
        'organismo.estado',
      ])
      .where('(usuario.estado = :estado)')
      .setParameter('idRol', IdRolEnum.VENTANILLA)
      .setParameter('estado', 'ACTIVO')

    return await query.getMany()
  }
}
