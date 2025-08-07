import { MigrationInterface, QueryRunner } from 'typeorm'

export class ActualizarOrdenSubmodulos1730302140475
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
              UPDATE usuarios.modulos
              SET propiedades = jsonb_set(propiedades, '{orden}', '3', false)
              WHERE url='/admin/destinatarios' AND nombre='destinatarios';
            `)
    await queryRunner.query(`
              UPDATE usuarios.modulos
              SET propiedades = jsonb_set(propiedades, '{orden}', '4', false)
              WHERE url='/admin/proveidos' AND nombre='proveidos';
            `)
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
