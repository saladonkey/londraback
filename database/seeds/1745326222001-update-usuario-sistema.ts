import { NOMBRE_USUARIO_SISTEMA } from '../../src/common/constants'
import { MigrationInterface, QueryRunner } from 'typeorm'

export class UpdateUsuarioSistema1745326222001 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE usuarios.personas
        SET genero = NULL
        WHERE nombres = $1
        `,
      [NOMBRE_USUARIO_SISTEMA]
    )
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
