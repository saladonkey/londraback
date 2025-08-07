import { MigrationInterface, QueryRunner } from 'typeorm'

export class HistoricoArchivos1713367431743 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `create schema if not exists ${process.env.DB_SCHEMA_HISTORICO_DOCUMENTOS};`
    )

    /// archivos_adjuntos.entity
    await queryRunner.manager.query(`
      create or replace function ${process.env.DB_SCHEMA_HISTORICO_DOCUMENTOS}.f_trigger_archivos_adjuntos()
      returns trigger as
      $$
      begin
        insert into ${process.env.DB_SCHEMA_HISTORICO_DOCUMENTOS}.archivos_adjuntos(
          fecha_creacion_historico,
          id_archivo_adjunto,
          nombre_fisico,
          hash_archivo,
          id_documento,
          _transaccion,
          _estado,
          _usuario_creacion,
          _fecha_creacion,
          _usuario_modificacion,
          _fecha_modificacion
        )
        values(
          NOW(),
          old.id,
          old.nombre_fisico,
          old.hash_archivo,
          old.id_documento,
          old._transaccion,
          old._estado,
          old._usuario_creacion,
          old._fecha_creacion,
          old._usuario_modificacion,
          old._fecha_modificacion
        );
      return new;
      end;
      $$ 
      language 'plpgsql';
    `)
    await queryRunner.manager.query(`
      drop trigger if exists trigger_archivos_adjuntos on ${process.env.DB_SCHEMA_DOCUMENTOS}.archivos_adjuntos;
      create trigger trigger_archivos_adjuntos
      before update 
      on ${process.env.DB_SCHEMA_DOCUMENTOS}.archivos_adjuntos
      for each row
      execute procedure ${process.env.DB_SCHEMA_HISTORICO_DOCUMENTOS}.f_trigger_archivos_adjuntos();
    `)

    /// archivos_generados.entity
    await queryRunner.manager.query(`
      create or replace function ${process.env.DB_SCHEMA_HISTORICO_DOCUMENTOS}.f_trigger_archivos_generados()
      returns trigger as
      $$
      begin
        insert into ${process.env.DB_SCHEMA_HISTORICO_DOCUMENTOS}.archivos_generados(
          fecha_creacion_historico,
          id_archivo_generado,
          nombre_fisico,
          hash_archivo,
          id_documento,
          _transaccion,
          _estado,
          _usuario_creacion,
          _fecha_creacion,
          _usuario_modificacion,
          _fecha_modificacion
        )
        values(
          NOW(),
          old.id,
          old.nombre_fisico,
          old.hash_archivo,
          old.id_documento,
          old._transaccion,
          old._estado,
          old._usuario_creacion,
          old._fecha_creacion,
          old._usuario_modificacion,
          old._fecha_modificacion
        );
      return new;
      end;
      $$ 
      language 'plpgsql';
    `)
    await queryRunner.manager.query(`
      drop trigger if exists trigger_archivos_generados on ${process.env.DB_SCHEMA_DOCUMENTOS}.archivos_generados;
      create trigger trigger_archivos_generados
      before update 
      on ${process.env.DB_SCHEMA_DOCUMENTOS}.archivos_generados
      for each row
      execute procedure ${process.env.DB_SCHEMA_HISTORICO_DOCUMENTOS}.f_trigger_archivos_generados();
    `)
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
