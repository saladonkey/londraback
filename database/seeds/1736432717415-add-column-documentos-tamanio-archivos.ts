import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm'

export class AddColumnDocumentosTamanioArchivos1736432717415
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const schema = process.env.DB_SCHEMA_DOCUMENTOS
    const table = await queryRunner.getTable(`${schema}.documentos`)
    if (table) {
      const columnTamanioArchivoGenerado = table.columns.find(
        (c) => c.name === 'tamanio_archivo_generado'
      )
      if (!columnTamanioArchivoGenerado) {
        await queryRunner.addColumn(
          `${schema}.documentos`,
          new TableColumn({
            name: 'tamanio_archivo_generado',
            type: 'bigint',
            default: 0,
            comment: 'Tamaño del archivo generado',
          })
        )
      }
      const columnTamanioArchivosAdjuntos = table.columns.find(
        (c) => c.name === 'tamanio_archivos_adjuntos'
      )
      if (!columnTamanioArchivosAdjuntos) {
        await queryRunner.addColumn(
          `${schema}.documentos`,
          new TableColumn({
            name: 'tamanio_archivos_adjuntos',
            type: 'bigint',
            default: 0,
            comment: 'Suma total del tamaño de los archivos adjuntos',
          })
        )
      }
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
