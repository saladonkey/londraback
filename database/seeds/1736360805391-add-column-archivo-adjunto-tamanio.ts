import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm'

export class AddColumnArchivoAdjuntoTamanio1736360805391
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const schema = process.env.DB_SCHEMA_DOCUMENTOS
    const table = await queryRunner.getTable(`${schema}.archivos_adjuntos`)
    if (table) {
      const column = table.columns.find((c) => c.name === 'tamanio_archivo')
      if (!column) {
        await queryRunner.addColumn(
          `${schema}.archivos_adjuntos`,
          new TableColumn({
            name: 'tamanio_archivo',
            type: 'bigint',
            default: 0,
            comment: 'Tamaño del archivo adjunto en bytes',
          })
        )
      }
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
