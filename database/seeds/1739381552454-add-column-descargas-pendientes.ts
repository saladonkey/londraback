import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm'

export class AddColumnDescargasPendientes1739381552454
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable(
      'documentos.solicitudes_externas_entrada'
    )

    if (!table) return

    const existColumn = table.columns.find(
      (c) => c.name === 'descargas_pendientes'
    )

    // AGREGAMOS UNA COLUMNA DE TIPO JSONB PARA ALMACENAR LAS DESCARGAS PENDIENTES
    if (!existColumn) {
      await queryRunner.addColumn(
        'documentos.solicitudes_externas_entrada',
        new TableColumn({
          name: 'descargas_pendientes',
          type: 'jsonb',
          isNullable: true,
          comment:
            'Descargas pendientes de los archivos de la solicitud externa',
        })
      )
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
