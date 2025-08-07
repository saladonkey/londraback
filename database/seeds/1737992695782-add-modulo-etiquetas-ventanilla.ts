import { MigrationInterface, QueryRunner } from 'typeorm'
import { MenuItemType } from './1724689022262-insert-modulos-invisibles'
import {
  Propiedades,
  Modulo,
} from '../../src/core/authorization/entity/modulo.entity'
import { USUARIO_SISTEMA } from '../../src/common/constants'

export class AddModuloEtiquetasVentanilla1737992695782
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const items: MenuItemType[] = [
      {
        nombre: 'etiquetas',
        url: '/admin/ventanilla-etiquetas',
        label: 'Etiquetas',
        propiedades: {
          descripcion:
            'Para la vista hojas de ruta por etiqueta para usuarios con rol ventanilla y gestor correspondencia',
          orden: 1,
          invisible: true,
        },
      },
    ]

    const moduloInivisible = await queryRunner.manager.findOne(Modulo, {
      where: { nombre: 'invisible' },
    })

    if (!moduloInivisible) return

    for (const item of items) {
      const propiedades: Propiedades = {
        orden: item.propiedades.orden,
        descripcion: item.propiedades.descripcion,
        invisible: item.propiedades.invisible,
      }

      await queryRunner.manager.save(
        new Modulo({
          nombre: item.nombre,
          url: item.url,
          label: item.label,
          propiedades: propiedades,
          estado: 'ACTIVO',
          transaccion: 'SEEDS',
          usuarioCreacion: USUARIO_SISTEMA,
          idModulo: moduloInivisible.id,
        })
      )
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
