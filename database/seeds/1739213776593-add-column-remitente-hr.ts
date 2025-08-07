import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm'

export class AddColumnRemitenteHr1739213776593 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('hojas_ruta.hojas_ruta')

    if (!table) return

    const existColumn = table.columns.find((c) => c.name === 'remitente')
    if (!existColumn) {
      await queryRunner.addColumn(
        'hojas_ruta.hojas_ruta',
        new TableColumn({
          name: 'remitente',
          isNullable: true,
          type: 'varchar',
          comment: 'Nombre del remitente de la hoja de ruta',
        })
      )
    }

    // COMPLETAMOS LA COLUMNA CON LOS DATOS DE LOS REMITENTES
    const hojasRutaExistentes = await queryRunner.query(
      `SELECT id, datos_solicitante FROM hojas_ruta.hojas_ruta`
    )
    if (hojasRutaExistentes.length > 0) {
      for (const hojaRuta of hojasRutaExistentes) {
        const { id, datos_solicitante } = hojaRuta
        const { nombrePersona, titulo, solicitante } = datos_solicitante

        const remitente =
          solicitante === 'PERSONA_NATURAL' || solicitante === 'USUARIO_INTERNO'
            ? nombrePersona
            : titulo

        await queryRunner.query(
          `UPDATE hojas_ruta.hojas_ruta SET remitente = '${remitente}' WHERE id = '${id}'`
        )
      }
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
