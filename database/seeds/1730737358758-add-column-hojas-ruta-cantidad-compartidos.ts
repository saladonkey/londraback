import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm'

export class AddColumnHojasRutaCantidadCompartidos1730737358758
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const schema = process.env.DB_SCHEMA_HOJAS_RUTA
    const table = await queryRunner.getTable(`${schema}.hojas_ruta`)
    if (table) {
      const column = table.columns.find(
        (c) => c.name === 'cantidad_usuarios_compartidos'
      )
      if (!column) {
        await queryRunner.addColumn(
          `${schema}.hojas_ruta`,
          new TableColumn({
            name: 'cantidad_usuarios_compartidos',
            type: 'integer',
            default: 0,
            comment:
              'Cantidad de usuarios con los que se compartió la hoja de ruta',
          })
        )
      }
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
