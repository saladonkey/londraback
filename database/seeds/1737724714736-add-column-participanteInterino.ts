import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm'

export class AddColumnParticipanteInterino1737724714736
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const table1 = await queryRunner.getTable('hojas_ruta.derivaciones')
    if (table1) {
      const column = table1.columns.find(
        (c) => c.name === 'participante_interino'
      )
      if (!column) {
        await queryRunner.addColumn(
          'hojas_ruta.derivaciones',
          new TableColumn({
            type: 'boolean',
            name: 'participante_interino',
            isNullable: true,
            comment:
              'Indica si el participante al que se le derivó la hoja de ruta tiene cargo interino o no',
          })
        )
      }
    }

    const table2 = await queryRunner.getTable('documentos.participantes_doc')
    if (table2) {
      const column = table2.columns.find(
        (c) => c.name === 'participante_interino'
      )
      if (!column) {
        await queryRunner.addColumn(
          'documentos.participantes_doc',
          new TableColumn({
            type: 'boolean',
            name: 'participante_interino',
            isNullable: true,
            comment: 'Indica si el participante tiene cargo interino o no',
          })
        )
      }
    }

    const table3 = await queryRunner.getTable(
      'hojas_ruta.participantes_hojas_ruta'
    )
    if (table3) {
      const column = table3.columns.find(
        (c) => c.name === 'participante_interino'
      )
      if (!column) {
        await queryRunner.addColumn(
          'hojas_ruta.participantes_hojas_ruta',
          new TableColumn({
            type: 'boolean',
            name: 'participante_interino',
            isNullable: true,
            comment: 'Indica si el participante tiene cargo interino o no',
          })
        )
      }
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
