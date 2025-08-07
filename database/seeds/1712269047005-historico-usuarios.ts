import { MigrationInterface, QueryRunner } from 'typeorm'

export class HistoricoUsuarios1712269047005 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `create schema if not exists ${process.env.DB_SCHEMA_HISTORICO_USUARIOS};`
    )
    await queryRunner.manager.query(`
      create or replace function ${process.env.DB_SCHEMA_HISTORICO_USUARIOS}.f_trigger_usuarios()
      returns trigger as
      $$
      begin
        insert into ${process.env.DB_SCHEMA_HISTORICO_USUARIOS}.usuarios(
          fecha_creacion_historico,
          id_usuario,
          usuario,
          contrasena,
          ciudadania_digital,
          correo_electronico,
          intentos,
          codigo_desbloqueo,
          codigo_recuperacion,
          codigo_transaccion,
          codigo_activacion,
          fecha_bloqueo,
          id_persona,
          justificacion_cambio_estado,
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
          old.usuario,
          old.contrasena,
          old.ciudadania_digital,
          old.correo_electronico,
          old.intentos,
          old.codigo_desbloqueo,
          old.codigo_recuperacion,
          old.codigo_transaccion,
          old.codigo_activacion,
          old.fecha_bloqueo,
          old.id_persona,
          old.justificacion_cambio_estado,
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
      drop trigger if exists trigger_usuarios on ${process.env.DB_SCHEMA_USUARIOS}.usuarios;
      create trigger trigger_usuarios
      before update 
      on ${process.env.DB_SCHEMA_USUARIOS}.usuarios
      for each row
      execute procedure ${process.env.DB_SCHEMA_HISTORICO_USUARIOS}.f_trigger_usuarios();
    `)
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
