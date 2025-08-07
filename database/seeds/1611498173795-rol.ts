import { RolEnum } from '../../src/core/authorization/rol.enum'
import { Rol } from '../../src/core/authorization/entity/rol.entity'
import { MigrationInterface, QueryRunner } from 'typeorm'
import { USUARIO_SISTEMA } from '../../src/common/constants'

export class rol1611498173795 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const items = [
      {
        // id: '1',
        rol: RolEnum.ADMINISTRADOR_ENTIDAD,
        nombre: 'Administrador de entidad',
      },
      {
        // id: '2',
        rol: RolEnum.CIUDADANO,
        nombre: 'Ciudadano',
        bandejaPrincipal: '/admin/solicitudes',
      },
      {
        // id: '3',
        rol: RolEnum.ENTIDAD_PUBLICA,
        nombre: 'Entidad Pública',
        bandejaPrincipal: '/admin/solicitudes',
      },
      {
        // id: '4',
        rol: RolEnum.VENTANILLA,
        nombre: 'Ventanilla',
        bandejaPrincipal: '/admin/bandeja',
      },
      {
        // id: '5',
        rol: RolEnum.GESTOR_CORRESPONDENCIA,
        nombre: 'Gestor de correspondencia',
        bandejaPrincipal: '/admin/bandeja',
      },
      {
        // id: '6',
        rol: RolEnum.FUNCIONARIO,
        nombre: 'Servidor público',
        bandejaPrincipal: '/admin/hojas-ruta',
      },
      {
        // id: '7',
        rol: RolEnum.SECRETARIO,
        nombre: 'Secretario',
      },
    ]
    const roles = items.map((item) => {
      return new Rol({
        rol: item.rol,
        nombre: item.nombre,
        estado: item.rol === RolEnum.SECRETARIO ? 'INACTIVO' : 'ACTIVO',
        bandejaPrincipal: item.bandejaPrincipal,
        transaccion: 'SEEDS',
        usuarioCreacion: USUARIO_SISTEMA,
      })
    })
    await queryRunner.manager.save(roles)
  }

  /* eslint-disable */
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
