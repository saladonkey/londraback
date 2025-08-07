import { MigrationInterface, QueryRunner } from 'typeorm'

export class UpdateVerificarCasbin1734377262229 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
    UPDATE usuarios.casbin_rule
    SET v1 = '/api/admin/usuarios-internos/verificar/usuario'
    WHERE v1 = '/api/admin/usuarios-internos/verificar/usuario/ciudadania';
`)
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
