import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm'

export class AddColumnConfigPagina1737388044006 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('administracion.plantillas')
    if (table) {
      const column = table.columns.find((c) => c.name === 'config_pagina')
      if (!column) {
        await queryRunner.addColumn(
          'administracion.plantillas',
          new TableColumn({
            name: 'config_pagina',
            type: 'jsonb',
            isNullable: true,
            comment: 'Parámetros de impresión de la página para el formato PDF',
          })
        )
      }
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
