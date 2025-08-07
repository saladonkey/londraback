import { Usuario } from '../entity/usuario.entity'
import { Injectable } from '@nestjs/common'
import { DataSource } from 'typeorm'
import { IdRolEnum } from '../../authorization/rol.enum'
import { UsuarioCargoEstado } from '../../../application/admin/cargos/constant'

@Injectable()
export class VerificaAccesoRepository {
  constructor(private dataSource: DataSource) {}

  async obtenerInfoEstadoUsuario(idUsuario: string, idRol: string) {
    if (idRol === IdRolEnum.ADMINISTRADOR_ENTIDAD) {
      return await this.accesoAdminEntidad(idUsuario)
    }
    if (idRol === IdRolEnum.ADMINISTRADOR_CONTACTOS) {
      return await this.accesoAdminContactos(idUsuario)
    }
    if (idRol === IdRolEnum.CIUDADANO) {
      return await this.accesoCiudadano(idUsuario)
    }
    if (idRol === IdRolEnum.ENTIDAD_PUBLICA) {
      return await this.accesoEntidadPublica(idUsuario)
    }
    if (idRol === IdRolEnum.FUNCIONARIO) {
      return await this.accesoFuncionario(idUsuario)
    }
    if (idRol === IdRolEnum.GESTOR_CORRESPONDENCIA) {
      return await this.accesoGestorCorrespondencia(idUsuario)
    }
    if (idRol === IdRolEnum.GESTOR_SALIDA) {
      return await this.accesoGestorSalida(idUsuario)
    }
    if (idRol === IdRolEnum.VENTANILLA) {
      return await this.accesoVentanilla(idUsuario)
    }
    if (idRol === IdRolEnum.SECRETARIO) {
      return await this.accesoSecretario(idUsuario)
    }
    throw new Error('Rol no identificado')
  }

  private async accesoAdminEntidad(idUsuario: string) {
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
      .select([
        'usuario.id',
        'usuario.estado',
        'persona.id',
        'persona.nroDocumento',
        'persona.estado',
        'usuarioRol.idRol',
        'usuarioRol.estado',
      ])
      .where('(usuario.id = :idUsuario AND usuario.estado = :estado)')
      .setParameter('idUsuario', idUsuario)
      .setParameter('idRol', IdRolEnum.ADMINISTRADOR_ENTIDAD)
      .setParameter('estado', 'ACTIVO')

    return await query.getOne()
  }

  private async accesoAdminContactos(idUsuario: string) {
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
      .select([
        'usuario.id',
        'usuario.estado',
        'persona.id',
        'persona.nroDocumento',
        'persona.estado',
        'usuarioRol.idRol',
        'usuarioRol.estado',
      ])
      .where('(usuario.id = :idUsuario AND usuario.estado = :estado)')
      .setParameter('idUsuario', idUsuario)
      .setParameter('idRol', IdRolEnum.ADMINISTRADOR_CONTACTOS)
      .setParameter('estado', 'ACTIVO')

    return await query.getOne()
  }

  private async accesoCiudadano(idUsuario: string) {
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
      .select([
        'usuario.id',
        'usuario.usuario',
        'usuario.estado',
        'persona.id',
        'persona.nroDocumento',
        'persona.estado',
        'usuarioRol.idRol',
        'usuarioRol.estado',
      ])
      .where('(usuario.id = :idUsuario AND usuario.estado = :estado)')
      .setParameter('idUsuario', idUsuario)
      .setParameter('idRol', IdRolEnum.CIUDADANO)
      .setParameter('estado', 'ACTIVO')

    return await query.getOne()
  }

  private async accesoEntidadPublica(idUsuario: string) {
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
      .innerJoinAndSelect(
        'persona.ciudadanoEntidadList',
        'ciudadanoEntidadList',
        'ciudadanoEntidadList.estado = :estado'
      )
      .innerJoinAndSelect(
        'ciudadanoEntidadList.entidad',
        'entidad',
        'entidad.estado = :estado'
      )
      .select([
        'usuario.id',
        'usuario.estado',
        'persona.id',
        'persona.nroDocumento',
        'persona.estado',
        'usuarioRol.idRol',
        'usuarioRol.estado',
        'ciudadanoEntidadList.id',
        'ciudadanoEntidadList.estado',
        'entidad.id',
        'entidad.nombre',
        'entidad.estado',
      ])
      .where('(usuario.id = :idUsuario AND usuario.estado = :estado)')
      .setParameter('idUsuario', idUsuario)
      .setParameter('idRol', IdRolEnum.ENTIDAD_PUBLICA)
      .setParameter('estado', 'ACTIVO')

    return await query.getOne()
  }

  private async accesoFuncionario(idUsuario: string) {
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
        'persona.nroDocumento',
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
        'cargo.tipo',
        'organismo.id',
        'organismo.estado',
        'organismoRegional.id',
        'organismoRegional.estado',
        'regional.id',
        'regional.estado',
      ])
      .where('(usuario.id = :idUsuario AND usuario.estado = :estado)')
      .setParameter('idUsuario', idUsuario)
      .setParameter('idRol', IdRolEnum.FUNCIONARIO)
      .setParameter('estado', 'ACTIVO')

    return await query.getOne()
  }

  private async accesoGestorSalida(idUsuario: string) {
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
      .innerJoinAndSelect(
        'usuario.usuarioGestorList',
        'usuarioGestorList',
        'usuarioGestorList.estado = :estado'
      )
      .innerJoinAndSelect(
        'usuarioGestorList.gestorCorrespondencia',
        'gestorCorrespondencia',
        'gestorCorrespondencia.gestorSalida = :gestorSalida AND gestorCorrespondencia.estado = :estado',
        { gestorSalida: true, estado: 'ACTIVO' }
      )
      .innerJoinAndSelect(
        'gestorCorrespondencia.regional',
        'regional',
        'regional.estado = :estado'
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
      .select([
        'usuario.id',
        'usuario.estado',
        'persona.id',
        'persona.nroDocumento',
        'persona.estado',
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
      .where('(usuario.id = :idUsuario AND usuario.estado = :estado)')
      .setParameter('idUsuario', idUsuario)
      .setParameter('idRol', IdRolEnum.GESTOR_SALIDA)

    return await query.getOne()
  }

  private async accesoGestorCorrespondencia(idUsuario: string) {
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
      .innerJoinAndSelect(
        'usuario.usuarioGestorList',
        'usuarioGestorList',
        'usuarioGestorList.estado = :estado'
      )
      .innerJoinAndSelect(
        'usuarioGestorList.gestorCorrespondencia',
        'gestorCorrespondencia',
        'gestorCorrespondencia.gestorSalida = :gestorSalida AND gestorCorrespondencia.estado = :estado'
      )
      .innerJoinAndSelect(
        'gestorCorrespondencia.regional',
        'regional',
        'regional.estado = :estado'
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
      .select([
        'usuario.id',
        'usuario.estado',
        'persona.id',
        'persona.nroDocumento',
        'persona.estado',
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
      .where('(usuario.id = :idUsuario AND usuario.estado = :estado)')
      .setParameter('idUsuario', idUsuario)
      .setParameter('idRol', IdRolEnum.GESTOR_CORRESPONDENCIA)
      .setParameter('estado', 'ACTIVO')
      .setParameter('gestorSalida', false)

    return await query.getOne()
  }

  private async accesoVentanilla(idUsuario: string) {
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
      .select([
        'usuario.id',
        'usuario.estado',
        'persona.id',
        'persona.nroDocumento',
        'persona.estado',
        'usuarioRol.idRol',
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
      .where('(usuario.id = :idUsuario AND usuario.estado = :estado)')
      .setParameter('idUsuario', idUsuario)
      .setParameter('idRol', IdRolEnum.VENTANILLA)
      .setParameter('estado', 'ACTIVO')

    return await query.getOne()
  }

  private async accesoSecretario(idUsuario: string) {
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
      .select([
        'usuario.id',
        'usuario.estado',
        'persona.id',
        'persona.nroDocumento',
        'persona.estado',
        'usuarioRol.idRol',
        'usuarioRol.estado',
      ])
      .where('(usuario.id = :idUsuario AND usuario.estado = :estado)')
      .setParameter('idUsuario', idUsuario)
      .setParameter('idRol', IdRolEnum.SECRETARIO)
      .setParameter('estado', 'ACTIVO')

    return await query.getOne()
  }
}
