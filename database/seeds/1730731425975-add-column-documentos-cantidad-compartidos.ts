import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm'

export class AddColumnDocumentosCantidadCompartidos1730731425975
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const schema = process.env.DB_SCHEMA_DOCUMENTOS
    const table = await queryRunner.getTable(`${schema}.documentos`)
    if (table) {
      const column = table.columns.find(
        (c) => c.name === 'cantidad_usuarios_compartidos'
      )
      if (!column) {
        await queryRunner.addColumn(
          `${schema}.documentos`,
          new TableColumn({
            name: 'cantidad_usuarios_compartidos',
            type: 'integer',
            default: 0,
            comment:
              'Cantidad de usuarios con los que se compartió el documento',
          })
        )
      }
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
