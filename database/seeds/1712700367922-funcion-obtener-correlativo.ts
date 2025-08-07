import { MigrationInterface, QueryRunner } from 'typeorm'

export class FuncionObtenerCorrelativo1712700367922
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE OR REPLACE FUNCTION
      ${process.env.DB_SCHEMA_HOJAS_RUTA}.obtener_correlativo(
        p_gestion integer,
        p_origen varchar,
        p_sigla_regional varchar
      ) RETURNS integer AS $$
      DECLARE
        v_correlativo integer;
      begin
        if p_sigla_regional is not null then
          select correlativo into v_correlativo
        FROM  ${process.env.DB_SCHEMA_HOJAS_RUTA}.correlativo_hoja_ruta 
        WHERE gestion = p_gestion AND origen = p_origen 
            AND sigla_regional = p_sigla_regional for update;
        end if;
        if p_sigla_regional is null then
          select correlativo into v_correlativo
        FROM  ${process.env.DB_SCHEMA_HOJAS_RUTA}.correlativo_hoja_ruta 
        WHERE gestion = p_gestion AND origen = p_origen for update;
        end if;
        RETURN coalesce(v_correlativo, 0);
      END;
    $$ LANGUAGE plpgsql;`)
  }
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
