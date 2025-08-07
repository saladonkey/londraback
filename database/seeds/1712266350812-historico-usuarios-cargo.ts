import { MigrationInterface, QueryRunner } from 'typeorm'

export class HistoricoUsuariosCargo1712266350812 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `create schema if not exists ${process.env.DB_SCHEMA_HISTORICO_ADMINISTRACION};`
    )
    await queryRunner.manager.query(`
      create or replace function ${process.env.DB_SCHEMA_HISTORICO_ADMINISTRACION}.f_trigger_usuarios_cargo()
      returns trigger as
      $$
      begin
        insert into ${process.env.DB_SCHEMA_HISTORICO_ADMINISTRACION}.usuarios_cargo(
          fecha_creacion_historico,
          id_usuario_cargo,
          id_usuario,
          id_cargo,
          param_tipo_asignacion,
          fecha_asignacion,
          fecha_finalizacion,
          fecha_inicio,
          fecha_fin,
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
          old.id_usuario,
          old.id_cargo,
          old.param_tipo_asignacion,
          old.fecha_asignacion,
          old.fecha_finalizacion,
          old.fecha_inicio,
          old.fecha_fin,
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
      drop trigger if exists trigger_usuarios_cargo on ${process.env.DB_SCHEMA_ADMINISTRACION}.usuarios_cargo;
      create trigger trigger_usuarios_cargo
      before update 
      on ${process.env.DB_SCHEMA_ADMINISTRACION}.usuarios_cargo
      for each row
      execute procedure ${process.env.DB_SCHEMA_HISTORICO_ADMINISTRACION}.f_trigger_usuarios_cargo();
    `)
  }
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
