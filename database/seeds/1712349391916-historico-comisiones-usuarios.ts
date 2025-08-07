import { MigrationInterface, QueryRunner } from 'typeorm'

export class HistoricoComisionesUsuarios1712349391916
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `create schema if not exists ${process.env.DB_SCHEMA_HISTORICO_ADMINISTRACION};`
    )
    await queryRunner.manager.query(`
      create or replace function ${process.env.DB_SCHEMA_HISTORICO_ADMINISTRACION}.f_trigger_comisiones_usuarios()
      returns trigger as
      $$
      begin
        insert into ${process.env.DB_SCHEMA_HISTORICO_ADMINISTRACION}.comisiones_usuarios(
          fecha_creacion_historico,
          id_comision_usuario,
          id_usuario,
          id_organismo,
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
          old.id_organismo,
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
      drop trigger if exists trigger_comisiones_usuarios on ${process.env.DB_SCHEMA_ADMINISTRACION}.comisiones_usuarios;
      create trigger trigger_comisiones_usuarios
      before update 
      on ${process.env.DB_SCHEMA_ADMINISTRACION}.comisiones_usuarios
      for each row
      execute procedure ${process.env.DB_SCHEMA_HISTORICO_ADMINISTRACION}.f_trigger_comisiones_usuarios();
    `)
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
