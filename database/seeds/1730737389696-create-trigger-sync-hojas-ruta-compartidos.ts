import { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateTriggerSyncHojasRutaCompartidos1730737389696
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const schema = process.env.DB_SCHEMA_HOJAS_RUTA
    await queryRunner.manager.query(`
        CREATE OR REPLACE FUNCTION ${schema}.fn_sync_hojas_ruta_compartidos()
        RETURNS TRIGGER AS $$
        BEGIN
            IF TG_OP = 'INSERT' THEN
                UPDATE ${schema}.hojas_ruta
                SET cantidad_usuarios_compartidos = (
                    SELECT COUNT(*) 
                    FROM ${schema}.accesos_hojas_ruta
                    WHERE id_hoja_ruta = NEW.id_hoja_ruta
                )
                WHERE id = NEW.id_hoja_ruta;
                RETURN NEW;
            ELSIF TG_OP = 'DELETE' THEN
                UPDATE ${schema}.hojas_ruta
                SET cantidad_usuarios_compartidos = (
                    SELECT COUNT(*)
                    FROM ${schema}.accesos_hojas_ruta
                    WHERE id_hoja_ruta = OLD.id_hoja_ruta  
                )
                WHERE id = OLD.id_hoja_ruta;
                RETURN OLD;
            END IF;
            RETURN NULL;
        END;
        $$ LANGUAGE plpgsql;
        DROP TRIGGER IF EXISTS tgr_sync_hojas_ruta_compartidos ON ${schema}.accesos_hojas_ruta;
        CREATE TRIGGER tgr_sync_hojas_ruta_compartidos
        AFTER INSERT OR DELETE ON ${schema}.accesos_hojas_ruta
        FOR EACH ROW EXECUTE FUNCTION ${schema}.fn_sync_hojas_ruta_compartidos();
    `)
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
