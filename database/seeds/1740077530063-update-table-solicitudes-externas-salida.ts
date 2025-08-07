import {
  MigrationInterface,
  QueryRunner,
  TableColumn,
  TableForeignKey,
} from 'typeorm'
import dotenv from 'dotenv'
dotenv.config()

export class UpdateTableSolicitudesExternasSalida1740077530063
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable(
      `${process.env.DB_SCHEMA_DOCUMENTOS}.solicitudes_externas_salida`
    )

    if (!table) return

    const columns = [
      {
        name: 'esta_con_gestor',
        type: 'boolean',
        isNullable: false,
        default: false,
        comment: 'Indica si la solicitud se encuentra con el gestor de salida',
      },
      {
        name: 'id_hoja_ruta',
        type: 'bigint',
        isNullable: true,
        comment: 'Id de la hoja de ruta asociada a la solicitud',
      },
      {
        name: 'id_gestor_salida',
        type: 'bigint',
        isNullable: true,
        comment: 'Id del gestor de salida asociado a la solicitud',
      },
    ]

    for (const column of columns) {
      const existColumn = table.columns.find((c) => c.name === column.name)
      if (!existColumn) {
        await queryRunner.addColumn(
          `${process.env.DB_SCHEMA_DOCUMENTOS}.solicitudes_externas_salida`,
          new TableColumn(column)
        )
      }
    }

    // CREAMOS LA RELACION ENTRE LA TABLA DE SOLICITUDES EXTERNAS SALIDA Y HOJAS DE RUTA
    const fk = table.foreignKeys.find(
      (fk) => fk.columnNames.indexOf('id_hoja_ruta') !== -1
    )
    if (!fk) {
      await queryRunner.createForeignKey(
        `${process.env.DB_SCHEMA_DOCUMENTOS}.solicitudes_externas_salida`,
        new TableForeignKey({
          columnNames: ['id_hoja_ruta'],
          referencedColumnNames: ['id'],
          referencedTableName: `${process.env.DB_SCHEMA_HOJAS_RUTA}.hojas_ruta`,
        })
      )
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
