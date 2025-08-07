import { USUARIO_SISTEMA } from '../../src/common/constants'
import { GestorCorrespondencia } from '../../src/application/admin/gestores-correspondencia/entity'
import { MigrationInterface, QueryRunner } from 'typeorm'
import { NOMBRE_GESTOR_DE_SALIDA } from '../../src/application/admin/regionales/constant'

export class AddColumnGestorSalida1738675499217 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable(
      'administracion.gestores_correspondencia'
    )
    if (table) {
      const column = table.columns.find((c) => c.name === 'gestor_salida')
      if (!column) {
        await queryRunner.query(
          `ALTER TABLE administracion.gestores_correspondencia ADD COLUMN gestor_salida BOOLEAN DEFAULT FALSE`
        )
      }

      // Eliminar restricción UNIQUE de 'id_regional' si existe
      const unique = table.uniques.find((u) =>
        u.columnNames.includes('id_regional')
      )
      if (unique) {
        const uniqueConstraintExists = await queryRunner.query(
          `SELECT 1 FROM information_schema.table_constraints WHERE table_name = 'gestores_correspondencia' AND constraint_name = $1`,
          [unique.name]
        )

        if (uniqueConstraintExists.length > 0) {
          await queryRunner.query(
            `ALTER TABLE administracion.gestores_correspondencia DROP CONSTRAINT "${unique.name}"`
          )
        } else {
          console.warn(
            `La restricción ${unique.name} no existe en la base de datos.`
          )
        }
      }
    }

    const regionales = await queryRunner.query(
      `SELECT id, nombre FROM administracion.regionales`
    )

    for (const regional of regionales) {
      const gestor = await queryRunner.query(
        `SELECT id FROM administracion.gestores_correspondencia WHERE id_regional = $1 AND gestor_salida = $2`,
        [regional.id, true]
      )

      if (!gestor.length) {
        const nombreGestorSalida = `${regional.nombre} - ${NOMBRE_GESTOR_DE_SALIDA}`

        const newGestor = new GestorCorrespondencia({
          idRegional: regional.id,
          gestorSalida: true,
          nombre: nombreGestorSalida,
          estado: 'ACTIVO',
          transaccion: 'SEEDS',
          usuarioCreacion: USUARIO_SISTEMA,
        })

        await queryRunner.manager.save(newGestor)
      }
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
