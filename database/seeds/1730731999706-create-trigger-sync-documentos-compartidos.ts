import { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateTriggerSyncDocumentosCompartidos1730731999706
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const schema = process.env.DB_SCHEMA_DOCUMENTOS
    await queryRunner.manager.query(`
        CREATE OR REPLACE FUNCTION ${schema}.fn_sync_documentos_compartidos()
        RETURNS TRIGGER AS $$
        BEGIN
            IF TG_OP = 'INSERT' THEN
                UPDATE ${schema}.documentos
                SET cantidad_usuarios_compartidos = (
                    SELECT COUNT(*) 
                    FROM ${schema}.accesos_documentos
                    WHERE id_documento = NEW.id_documento
                )
                WHERE id = NEW.id_documento;
                RETURN NEW;
            ELSIF TG_OP = 'DELETE' THEN
                UPDATE ${schema}.documentos
                SET cantidad_usuarios_compartidos = (
                    SELECT COUNT(*)
                    FROM ${schema}.accesos_documentos
                    WHERE id_documento = OLD.id_documento  
                )
                WHERE id = OLD.id_documento;
                RETURN OLD;
            END IF;
            RETURN NULL;
        END;
        $$ LANGUAGE plpgsql;
        DROP TRIGGER IF EXISTS tgr_sync_documentos_compartidos ON ${schema}.accesos_documentos;
        CREATE TRIGGER tgr_sync_documentos_compartidos
        AFTER INSERT OR DELETE ON ${schema}.accesos_documentos
        FOR EACH ROW EXECUTE FUNCTION ${schema}.fn_sync_documentos_compartidos();
    `)
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
