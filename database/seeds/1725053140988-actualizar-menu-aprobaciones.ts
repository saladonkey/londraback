import { MigrationInterface, QueryRunner } from 'typeorm'

export class ActualizarMenuAprobaciones1725053140988
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            UPDATE usuarios.modulos
            SET "label"='Aprobar y firmar'
            WHERE url='/admin/aprobaciones' AND nombre='aprobaciones';
          `)
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
