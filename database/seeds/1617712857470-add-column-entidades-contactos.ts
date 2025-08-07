import { datosContactosEntidadInicial } from 'src/application/admin/entidades/dto'
import { ENTIDAD_CERO } from 'src/common/constants'
import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm'

export class AddColumnEntidadesContactos1617712857470
  implements MigrationInterface
{
  idEntidad = ENTIDAD_CERO
  contactos = datosContactosEntidadInicial

  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('administracion.entidades')
    if (table) {
      const column = table.columns.find((c) => c.name === 'contactos')
      if (!column) {
        await queryRunner.addColumn(
          'administracion.entidades',
          new TableColumn({
            name: 'contactos',
            type: 'jsonb',
            isNullable: true,
            comment: 'Detalle de contactos del entidad inicial.',
          })
        )

        await queryRunner.manager.update(
          'administracion.entidades',
          { id: this.idEntidad },
          { contactos: this.contactos }
        )
      }
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
