import { DatoJSON } from '../../src/application/admin/plantillas/constant'
import { Componente } from '../../src/application/admin/plantillas/entity'
import {
  ComponenteId,
  EtiquetaComponente,
} from '../../src/application/componentes'
import { USUARIO_SISTEMA } from '../../src/common/constants'
import { MigrationInterface, QueryRunner } from 'typeorm'

export class AddComponenteReferenciaPlantilla1731937296260
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const componentesIniciales = [
      {
        id: ComponenteId.referenciaExterna, // 24
        etiqueta: EtiquetaComponente.referenciaExterna,
        nombre: 'Referencia - Plantillas',
        descripcion: 'Referencia a documentos externos',
        icono: 'insert_link',
        unico: true,
        valorEjemplo: {
          tipo: 'object',
          valor: {
            items: [
              { idDocumento: '1', cite: 'AGETIC/IT/0001/2023' },
              { idDocumento: '2', cite: 'AGETIC/IT/0002/2023' },
            ],
          },
        },
        valorInicial: {
          tipo: 'object',
          valor: {
            items: [],
          },
        },
        configInicial: {
          requerido: false,
        },
      },
    ]
    const componente = componentesIniciales.map((item) => {
      return new Componente({
        id: item.id,
        etiqueta: item.etiqueta,
        nombre: item.nombre,
        icono: item.icono,
        unico: item.unico,
        descripcion: item.descripcion,
        valorEjemplo: item.valorEjemplo as DatoJSON,
        valorInicial: item.valorInicial as DatoJSON,
        configInicial: item.configInicial,
        estado: 'ACTIVO',
        usuarioCreacion: USUARIO_SISTEMA,
        transaccion: 'SEEDS',
      })
    })
    await queryRunner.manager.save(componente)
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
