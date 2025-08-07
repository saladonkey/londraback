import { MigrationInterface, QueryRunner } from 'typeorm'
import { MenuItemType } from './1724689022262-insert-modulos-invisibles'
import {
  Propiedades,
  Modulo,
} from '../../src/core/authorization/entity/modulo.entity'
import { USUARIO_SISTEMA } from '../../src/common/constants'

export class AddCasbinGestorSalida1738682613821 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // #region CASBIN
    // await insertCasbinRules1617712857472.actualizarCASBIN(queryRunner)

    // #region MÓDULOS
    const items: MenuItemType[] = [
      {
        nombre: 'etiquetas',
        url: '/admin/gestor-etiquetas',
        label: 'Etiquetas',
        propiedades: {
          descripcion:
            'Para la vista hojas de ruta por etiqueta para usuarios con rol gestor de salida',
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

    // #region MÓDULOS - BANDEJA
    const moduloCorrespondencia = await queryRunner.manager.findOne(Modulo, {
      where: { nombre: 'correspondencia' },
    })

    if (!moduloCorrespondencia) return
    await queryRunner.manager.save(
      new Modulo({
        nombre: 'gestor-salida',
        url: '/admin/bandeja-salida',
        label: 'Hojas de ruta',
        propiedades: {
          icono: 'outbox',
          descripcion: 'Bandeja de salida',
          orden: 8,
        },
        estado: 'ACTIVO',
        transaccion: 'SEEDS',
        usuarioCreacion: USUARIO_SISTEMA,
        idModulo: moduloCorrespondencia.id,
      })
    )
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
