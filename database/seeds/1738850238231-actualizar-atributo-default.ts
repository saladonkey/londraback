import { MigrationInterface, QueryRunner } from 'typeorm'

export class ActualizarAtributoDefault1738850238231
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const schema = process.env.DB_SCHEMA_ADMINISTRACION
    await queryRunner.query(`
          DO $$ 
          BEGIN 
              IF EXISTS (
                  SELECT 1 
                  FROM pg_attribute a
                  JOIN pg_class c ON c.oid = a.attrelid
                  JOIN pg_namespace n ON n.oid = c.relnamespace
                  WHERE c.relname = 'destinatarios'
                  AND n.nspname = '${schema}' -- Verifica el esquema correcto
                  AND a.attname = 'habilitado_en_nido'
                  AND a.atthasdef -- Verifica si tiene un default
              ) THEN 
                  EXECUTE 'ALTER TABLE "${schema}".destinatarios ALTER COLUMN "habilitado_en_nido" DROP DEFAULT';
              END IF;
          END $$;
      `)
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const schema = process.env.DB_SCHEMA_ADMINISTRACION
    await queryRunner.query(`
          ALTER TABLE "${schema}".destinatarios ALTER COLUMN "habilitado_en_nido" SET DEFAULT false;
      `)
  }
}
