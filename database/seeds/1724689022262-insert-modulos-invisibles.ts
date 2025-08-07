import { MigrationInterface, QueryRunner } from 'typeorm'
import {
  Modulo,
  Propiedades,
} from '../../src/core/authorization/entity/modulo.entity'
import { USUARIO_SISTEMA } from '../../src/common/constants'

export type MenuItemType = {
  nombre: string
  url: string
  label: string
  propiedades: {
    icono?: string
    descripcion: string
    orden: number
    invisible?: boolean
  }
  subMenus?: Array<{
    nombre: string
    url: string
    label: string
    propiedades: {
      icono?: string
      descripcion: string
      orden: number
      invisible?: boolean
    }
  }>
}

export class InsertModulosInvisibles1724689022262
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const items: MenuItemType[] = [
      // PARA LAS VISTAS INVISIBLES
      {
        nombre: 'invisible',
        url: '/invisible',
        label: 'Invisible',
        propiedades: {
          descripcion: 'Para las rutas invisibles',
          orden: 99,
          invisible: true,
        },
        subMenus: [
          {
            nombre: 'etiquetas',
            url: '/admin/etiquetas',
            label: 'Etiquetas',
            propiedades: {
              descripcion: 'Para la vista hojas de ruta por etiqueta',
              orden: 1,
              invisible: true,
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

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
