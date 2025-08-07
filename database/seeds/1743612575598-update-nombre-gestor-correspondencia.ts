import { SUFIJO_GESTOR_CORRESPONDENCIA } from '../../src/application/admin/regionales/constant'
import { MigrationInterface, QueryRunner } from 'typeorm'

export class UpdateNombreGestorCorrespondencia1743612575598
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const queryGestores = await queryRunner.query(
      `SELECT * FROM ${process.env.DB_SCHEMA_ADMINISTRACION}.gestores_correspondencia WHERE gestor_salida = false`
    )

    for (const gestor of queryGestores) {
      const nombreGestor = gestor.nombre
      const nombreGestorActualizado = `${nombreGestor} - ${SUFIJO_GESTOR_CORRESPONDENCIA}`

      await queryRunner.query(
        `UPDATE ${process.env.DB_SCHEMA_ADMINISTRACION}.gestores_correspondencia SET nombre = '${nombreGestorActualizado}' WHERE id = ${gestor.id}`
      )
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
