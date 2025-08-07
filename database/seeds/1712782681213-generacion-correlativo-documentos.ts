import { MigrationInterface, QueryRunner } from 'typeorm'

export class GeneracionCorrelativoDocumentos1712782681213
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        if not exists(
          select distinct constraint_name
          from information_schema.constraint_column_usage
          where table_schema = '${process.env.DB_SCHEMA_DOCUMENTOS}'
            and table_name = 'correlativos_documentos'
            and constraint_name = 'UQ_correlativos_documentos'
        ) then
          alter table ${process.env.DB_SCHEMA_DOCUMENTOS}.correlativos_documentos
            add constraint UQ_correlativos_documentos unique nulls not distinct(
              gestion,
              correlativo,
              sigla_plantilla,
              sigla_regional,
              sigla_organismo
            );
        end if;
      END
      $$;
    `)
    await queryRunner.query(`CREATE OR REPLACE FUNCTION
      ${process.env.DB_SCHEMA_DOCUMENTOS}.obtener_correlativo(
        p_gestion integer,
        p_sigla_plantilla varchar,
        p_sigla_organismo varchar,
        p_sigla_regional varchar
      ) RETURNS SETOF ${process.env.DB_SCHEMA_DOCUMENTOS}.correlativos_documentos AS $$
      DECLARE
       	condicion varchar := 'select * from ${process.env.DB_SCHEMA_DOCUMENTOS}.correlativos_documentos where gestion = ' || p_gestion || ' and sigla_plantilla = ''' || p_sigla_plantilla || '''';
      BEGIN
        if p_sigla_regional is not null then
          condicion := condicion || ' and sigla_regional = ''' || p_sigla_regional || '''';
        end if;
        if p_sigla_organismo is not null then
          condicion := condicion || ' and sigla_organismo = ''' || p_sigla_organismo || '''';
        end if;
        condicion := condicion || ' order by id desc limit 1 for update;';
		    return query
        execute condicion;
        END;
      $$ LANGUAGE plpgsql;
    `)
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
