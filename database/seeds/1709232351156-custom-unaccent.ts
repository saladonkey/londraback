import { MigrationInterface, QueryRunner } from 'typeorm'

export class CustomUnaccent1709232351156 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE OR REPLACE FUNCTION ${process.env.DB_SCHEMA}.custom_unaccent(text)
    RETURNS text AS
    $func$
    SELECT translate(
        $1,
        'áéíóúÁÉÍÓÚ',
        'aeiouAEIOU'
    )
    $func$  LANGUAGE sql IMMUTABLE;`)
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
