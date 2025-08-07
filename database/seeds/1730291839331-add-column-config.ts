import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm'

export class AddColumnConfig1730291839331 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('documentos.documentos')
    if (table) {
      const column = table.columns.find((c) => c.name === 'config')
      if (!column) {
        await queryRunner.addColumn(
          'documentos.documentos',
          new TableColumn({
            name: 'config',
            type: 'jsonb',
            isNullable: true,
            comment: 'Parámetros de configuración del documento',
          })
        )
      }
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
