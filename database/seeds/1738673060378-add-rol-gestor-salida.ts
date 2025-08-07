import { MigrationInterface, QueryRunner } from 'typeorm'
import { Rol } from '../../src/core/authorization/entity/rol.entity'
import { USUARIO_SISTEMA } from '../../src/common/constants'
import { RolEnum } from '../../src/core/authorization/rol.enum'

export class AddRolGestorSalida1738673060378 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const newRol = new Rol({
      // id: '9',
      rol: RolEnum.GESTOR_SALIDA,
      nombre: 'Gestor de salida',
      bandejaPrincipal: '/admin/bandeja-salida',
      estado: 'ACTIVO',
      transaccion: 'SEEDS',
      usuarioCreacion: USUARIO_SISTEMA,
    })
    await queryRunner.manager.save(newRol)
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
