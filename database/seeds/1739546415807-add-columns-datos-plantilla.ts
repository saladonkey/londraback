import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm'
export class AddUpdateTableDatosPlantilla1739546415807
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable(
      `documentos.datos_plantilla_documento`
    )

    if (!table) return
    const newColumns = [
      {
        name: 'version',
        type: 'integer',
        isNullable: true,
        comment: 'Número de versión de la plantilla.',
      },
    ]
    for (const column of newColumns) {
      const existColumn = table.columns.find((c) => c.name === column.name)
      if (existColumn) continue

      await queryRunner.addColumn(
        `documentos.datos_plantilla_documento`,
        new TableColumn({
          name: column.name,
          type: column.type,
          isNullable: column.isNullable,
          comment: column.comment,
        })
      )
    }

    // Verificar y eliminar restricción única si existe
    const tableDocumentos = await queryRunner.getTable(`documentos.documentos`)
    if (!tableDocumentos) return

    const unique = tableDocumentos.uniques.find((u) =>
      u.columnNames.includes('id_plantilla_documento')
    )

    if (unique) {
      const uniqueConstraintExists = await queryRunner.query(
        `SELECT 1 FROM information_schema.table_constraints WHERE table_name = 'documentos' AND constraint_name = $1`,
        [unique.name]
      )

      if (uniqueConstraintExists.length > 0) {
        await queryRunner.query(
          `ALTER TABLE documentos.documentos DROP CONSTRAINT "${unique.name}"`
        )
      }
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
