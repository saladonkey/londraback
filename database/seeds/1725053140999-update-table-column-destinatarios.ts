import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm'

export class UpdateTableColumnDestinatarios1725053140999
  implements MigrationInterface
{
  private async updateColumn(
    queryRunner: QueryRunner,
    tableName: string,
    columnName: string,
    comment: string
  ): Promise<void> {
    const table = await queryRunner.getTable(tableName)
    if (table) {
      const column = table.columns.find((c) => c.name === columnName)
      if (column) {
        const updatedColumn = new TableColumn({
          ...column,
          isNullable: true,
          comment: comment,
        })

        await queryRunner.changeColumn(tableName, columnName, updatedColumn)
      }
    }
  }

  public async up(queryRunner: QueryRunner): Promise<void> {
    await this.updateColumn(
      queryRunner,
      'administracion.destinatarios',
      'nombreEntidad',
      'Nombre de la entidad'
    )
    await this.updateColumn(
      queryRunner,
      'administracion.destinatarios',
      'id_entidad_gob_bo',
      'Id de la entidad en el sistema de entidades de gob.bo'
    )
    await this.updateColumn(
      queryRunner,
      'administracion.destinatarios',
      'cargo',
      'Cargo del destinatario'
    )
    await this.updateColumn(
      queryRunner,
      'administracion.destinatarios',
      'direccion',
      'Direccion del destinatario'
    )

    const table = await queryRunner.getTable('administracion.destinatarios')
    if (table) {
      const column = table.columns.find((c) => c.name === 'tipo')
      if (!column) {
        await queryRunner.addColumn(
          'administracion.destinatarios',
          new TableColumn({
            name: 'tipo',
            type: 'varchar',
            isNullable: true,
            comment:
              'Tipo de destinatario: Entidad Publica, privada o Persona natural.',
          })
        )
      }
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {
    // Implementar la lógica para revertir los cambios si es necesario
  }
}
