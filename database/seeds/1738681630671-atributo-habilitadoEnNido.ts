import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm'

export class AtributoHabilitadoEnNido1738681630671
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const schema = process.env.DB_SCHEMA_ADMINISTRACION

    const table = await queryRunner.getTable(`${schema}.destinatarios`)
    if (table) {
      const columnHbilitadoEnNido = table.columns.find(
        (c) => c.name === 'habilitado_en_nido'
      )
      if (!columnHbilitadoEnNido) {
        await queryRunner.addColumn(
          `${schema}.destinatarios`,
          new TableColumn({
            name: 'habilitado_en_nido',
            type: 'boolean',
            isNullable: true,
            default: false,
            comment:
              'Indica si el destinatario (entidad pública) se encuentra registrado y habilitado en el Nido de Londras',
          })
        )
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const schema = process.env.DB_SCHEMA_ADMINISTRACION
    await queryRunner.dropColumn(
      `${schema}.destinatarios`,
      'habilitado_en_nido'
    )
  }
}
