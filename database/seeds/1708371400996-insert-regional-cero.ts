import { MigrationInterface, QueryRunner } from 'typeorm'
import { USUARIO_SISTEMA } from '../../src/common/constants'
import { Regional } from '../../src/application/admin/regionales/entity'
import { ParamColorRegional } from '../../src/common/constants/parametro.enum'
import { RegionalEstado } from '../../src/application/admin/regionales/constant'
import { GestorCorrespondencia } from '../../src/application/admin/gestores-correspondencia/entity'

export class InsertRegionalCero1708371400996 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const regionalCero = new Regional({
      // id: REGIONAL_CERO,
      nombre: 'Principal',
      sigla: 'R0',
      color: ParamColorRegional.COLOR_1,
      estado: RegionalEstado.ACTIVO,
      usuarioCreacion: USUARIO_SISTEMA,
      transaccion: 'SEEDS',
    })
    await queryRunner.manager.save(regionalCero)

    const gestorCorrespondenciaCero = new GestorCorrespondencia({
      // id: GESTOR_CORRESPONDENCIA_CERO,
      nombre: 'Principal',
      idRegional: regionalCero.id,
      estado: RegionalEstado.ACTIVO,
      usuarioCreacion: USUARIO_SISTEMA,
      transaccion: 'SEEDS',
    })
    await queryRunner.manager.save(gestorCorrespondenciaCero)
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
