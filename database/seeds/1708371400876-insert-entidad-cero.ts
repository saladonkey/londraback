import { Entidad } from 'src/application/admin/entidades/entity'
import { MigrationInterface, QueryRunner } from 'typeorm'
import { USUARIO_SISTEMA } from '../../src/common/constants'

export class InsertEntidadCero1708371400876 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const entidadCero = new Entidad({
      nombre: 'Entidad Cero',
      estado: 'ACTIVO',
      completado: false,
      sigla: '0',
      idEntidadGobBo: '0',
      usuarioCreacion: USUARIO_SISTEMA,
      transaccion: 'SEEDS',
    })

    await queryRunner.manager.save(entidadCero)
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
