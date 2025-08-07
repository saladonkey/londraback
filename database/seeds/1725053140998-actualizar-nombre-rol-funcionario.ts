import { MigrationInterface, QueryRunner } from 'typeorm'
import { RolEnum } from '../../src/core/authorization/rol.enum'

export class ActualizarNombreRolFuncionario1725053140998
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            UPDATE usuarios.roles
            SET "nombre" = 'Servidor público'
            WHERE rol = '${RolEnum.FUNCIONARIO}';
          `)
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
