import { MigrationInterface, QueryRunner } from 'typeorm'
import { MenuItemType } from './1724689022262-insert-modulos-invisibles'
import {
  Modulo,
  Propiedades,
} from '../../src/core/authorization/entity/modulo.entity'
import { USUARIO_SISTEMA } from 'src/common/constants'

export class AddModuloCompartir1728421140755 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const items: MenuItemType[] = [
      {
        nombre: 'compartidos',
        url: '/compartidos',
        label: 'Compartidos',
        propiedades: {
          descripcion:
            'Sección para ver documentos y hojas de ruta compartidas',
          orden: 5,
        },
        subMenus: [
          {
            nombre: 'conmigo',
            url: '/admin/compartidos',
            label: 'Compartidos conmigo',
            propiedades: {
              icono: 'share',
              descripcion: 'Para la vista de compartidos',
              orden: 1,
            },
          },
        ],
      },
    ]

    for (const item of items) {
      const propiedades: Propiedades = {
        orden: item.propiedades.orden,
        descripcion: item.propiedades.descripcion,
        invisible: item.propiedades.invisible,
      }
      const modulo = await queryRunner.manager.save(
        new Modulo({
          nombre: item.nombre,
          url: item.url,
          label: item.label,
          propiedades: propiedades,
          estado: 'ACTIVO',
          transaccion: 'SEEDS',
          usuarioCreacion: USUARIO_SISTEMA,
        })
      )

      if (!item.subMenus) continue

      for (const subMenu of item.subMenus) {
        const propiedad: Propiedades = {
          icono: subMenu.propiedades.icono,
          descripcion: subMenu.propiedades.descripcion,
          orden: subMenu.propiedades.orden,
          invisible: subMenu.propiedades.invisible,
        }
        await queryRunner.manager.save(
          new Modulo({
            nombre: subMenu.nombre,
            url: subMenu.url,
            label: subMenu.label,
            idModulo: modulo.id,
            propiedades: propiedad,
            estado: 'ACTIVO',
            transaccion: 'SEEDS',
            usuarioCreacion: USUARIO_SISTEMA,
          })
        )
      }
    }
  }

  /* eslint-disable */
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
