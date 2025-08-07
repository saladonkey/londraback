import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm'

export class AddColumnDocumentosAdjuntosAprobados1738348216327
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const schema = process.env.DB_SCHEMA_DOCUMENTOS
    const table = await queryRunner.getTable(`${schema}.documentos`)
    if (table) {
      const columnAdjuntosAprobadosFirmados = table.columns.find(
        (c) => c.name === 'adjuntos_aprobados_firmados'
      )
      if (!columnAdjuntosAprobadosFirmados) {
        await queryRunner.addColumn(
          `${schema}.documentos`,
          new TableColumn({
            name: 'adjuntos_aprobados_firmados',
            type: 'boolean',
            default: false,
            comment:
              'Indica si todos los adjuntos han sido aprobados o firmados',
          })
        )
      }
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
