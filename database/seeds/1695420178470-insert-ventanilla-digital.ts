import {
  TipoVentanilla,
  VentanillaEstado,
} from '../../src/application/admin/ventanillas/constant'
import { Ventanilla } from '../../src/application/admin/ventanillas/entity'
import { USUARIO_SISTEMA } from '../../src/common/constants'
import { MigrationInterface, QueryRunner } from 'typeorm'

export class InsertVentanillaDigital1695420178470
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const item = {
      //id: 1,
      nombre: 'Ventanilla digital',
      direccion: '',
      tipo: TipoVentanilla.DIGITAL,
    }

    const ventanillaDigital = new Ventanilla({
      nombre: item.nombre,
      direccion: item.direccion,
      tipo: item.tipo,
      estado: VentanillaEstado.ACTIVO,
      transaccion: 'SEEDS',
      usuarioCreacion: USUARIO_SISTEMA,
      idRegional: null,
    })
    await queryRunner.manager.save(ventanillaDigital)
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
