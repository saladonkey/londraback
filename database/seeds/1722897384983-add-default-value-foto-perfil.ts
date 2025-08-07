import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm'

export class AddDefaultValueFotoPerfil1722897384983
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('usuarios.personas')
    if (table) {
      const column = table.columns.find((c) => c.name === 'foto_perfil')
      if (column) {
        const currentDefault = column.default
        if (currentDefault !== undefined) {
          await queryRunner.changeColumn(
            'usuarios.personas',
            'foto_perfil',
            new TableColumn({
              name: 'foto_perfil',
              type: 'varchar',
              length: '255',
              isNullable: true, // Permitir valores null
              default: null, // Establecer null como valor por defecto
              comment: 'Nombre de la foto de perfil del usuario.',
            })
          )
        }
      }
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
