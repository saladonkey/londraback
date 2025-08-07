import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm'

export class AddColumnaPreferenciasUsuarios1722897384953
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('usuarios.usuarios')
    if (table) {
      const column = table.columns.find((c) => c.name === 'preferencias')
      if (!column) {
        await queryRunner.addColumn(
          'usuarios.usuarios',
          new TableColumn({
            name: 'preferencias',
            type: 'jsonb',
            isNullable: true,
            comment:
              'Preferencias del usuario, como tema, color de contraste, vista de bandeja y rotación automática.',
          })
        )
      }
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
