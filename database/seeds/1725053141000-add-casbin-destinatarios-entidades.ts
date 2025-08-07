import { MigrationInterface, QueryRunner } from 'typeorm'
import { insertCasbinRules1617712857472 } from './1617712857472-insert-casbin-rules'

export class AddCasbinDestinatariosEntidades1725053141000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await insertCasbinRules1617712857472.actualizarCASBIN(queryRunner)
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
