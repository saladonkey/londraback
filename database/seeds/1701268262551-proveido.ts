import { MigrationInterface, QueryRunner } from 'typeorm'
import { Proveido } from '../../src/application/parametricas/entity'
import { USUARIO_SISTEMA } from '../../src/common/constants'

export class Proveido1701268262551 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const items = [
      {
        proveido: 'Archivar',
      },
      {
        proveido: 'Atención Urgente',
      },
      {
        proveido: 'Elaborar Informe',
      },
      {
        proveido: 'Elaborar Respuesta',
      },
      {
        proveido: 'Para su atención',
      },
      {
        proveido: 'Para su conocimiento',
      },
      {
        proveido: 'Para su VoBo',
      },
      {
        proveido: 'Otro',
      },
    ]
    const proveido = items.map((item) => {
      return new Proveido({
        proveido: item.proveido,
        estado: 'ACTIVO',
        transaccion: 'SEEDS',
        usuarioCreacion: USUARIO_SISTEMA,
      })
    })
    await queryRunner.manager.save(proveido)
  }

  /* eslint-disable */
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
