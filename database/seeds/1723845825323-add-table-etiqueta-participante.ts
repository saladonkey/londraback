import { MigrationInterface, QueryRunner, Table, TableOptions } from 'typeorm'

export class AddTableEtiquetaParticipante1723845825323
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1ro - Crear la base desde cero con npm run setup
    // 2do - Crear una migracion y obtener la información de la tabla imprimiendo el siguiente mensaje:
    const tableInfo = await queryRunner.getTable(
      'hojas_ruta.etiquetas_participante_hr'
    )
    // 3ro - Reemplazar tableInfo con los datos obtenidos anteriormente removiendo las propiedades innecesarias
    // y sobretodo quitar las propiedades database, referencedDatabase, etc. (porque el nombre de la base de prod puede ser diferente)

    if (!tableInfo) {
      const datosTabla: TableOptions = {
        columns: [
          {
            isNullable: false,
            isGenerated: false,
            isPrimary: false,
            isUnique: false,
            isArray: false,
            length: '30',
            zerofill: false,
            unsigned: false,
            name: '_estado',
            type: 'character varying',
            comment: 'Estado del registro',
          },
          {
            isNullable: false,
            isGenerated: false,
            isPrimary: false,
            isUnique: false,
            isArray: false,
            length: '30',
            zerofill: false,
            unsigned: false,
            name: '_transaccion',
            type: 'character varying',
            comment: 'Tipo de operación ejecutada',
          },
          {
            isNullable: false,
            isGenerated: false,
            isPrimary: false,
            isUnique: false,
            isArray: false,
            length: '',
            zerofill: false,
            unsigned: false,
            name: '_usuario_creacion',
            type: 'bigint',
            comment: 'Id de usuario que creó el registro',
          },
          {
            isNullable: false,
            isGenerated: false,
            isPrimary: false,
            isUnique: false,
            isArray: false,
            length: '',
            zerofill: false,
            unsigned: false,
            name: '_fecha_creacion',
            type: 'timestamp without time zone',
            default: 'now()',
            comment: 'Fecha de creación',
          },
          {
            isNullable: true,
            isGenerated: false,
            isPrimary: false,
            isUnique: false,
            isArray: false,
            length: '',
            zerofill: false,
            unsigned: false,
            name: '_usuario_modificacion',
            type: 'bigint',
            comment: 'Id de usuario que realizo una modificación',
          },
          {
            isNullable: true,
            isGenerated: false,
            isPrimary: false,
            isUnique: false,
            isArray: false,
            length: '',
            zerofill: false,
            unsigned: false,
            name: '_fecha_modificacion',
            type: 'timestamp without time zone',
            default: 'now()',
            comment: 'Fecha en que se realizó una modificación',
          },
          {
            isNullable: false,
            isGenerated: true,
            isPrimary: true,
            isUnique: false,
            isArray: false,
            length: '',
            zerofill: false,
            unsigned: false,
            name: 'id',
            type: 'bigint',
            generationStrategy: 'increment',
            comment: 'Clave primaria de la tabla EtiquetaParticipanteHR',
          },
          {
            isNullable: false,
            isGenerated: false,
            isPrimary: false,
            isUnique: false,
            isArray: false,
            length: '',
            zerofill: false,
            unsigned: false,
            name: 'id_participante_hoja_ruta',
            type: 'bigint',
            comment: 'Clave foránea de la tabla ParticipanteHojaRuta',
          },
          {
            isNullable: false,
            isGenerated: false,
            isPrimary: false,
            isUnique: false,
            isArray: false,
            length: '',
            zerofill: false,
            unsigned: false,
            name: 'id_etiqueta',
            type: 'bigint',
            comment: 'Clave foranea de la tabla Etiqueta',
          },
        ],
        indices: [],
        foreignKeys: [
          {
            columnNames: ['id_participante_hoja_ruta'],
            referencedColumnNames: ['id'],
            name: 'FK_e8b0e63d97a5b252d3b6b622413',
            referencedSchema: 'hojas_ruta',
            referencedTableName: 'hojas_ruta.participantes_hojas_ruta',
            onDelete: 'NO ACTION',
            onUpdate: 'NO ACTION',
          },
          {
            columnNames: ['id_etiqueta'],
            referencedColumnNames: ['id'],
            name: 'FK_f6078564ea26ca2124fef854633',
            referencedSchema: 'hojas_ruta',
            referencedTableName: 'hojas_ruta.etiquetas',
            onDelete: 'NO ACTION',
            onUpdate: 'NO ACTION',
          },
        ],
        uniques: [],
        checks: [
          {
            columnNames: ['_estado'],
            name: 'CHK_62766d808172c46fe4dd84265e',
            expression:
              "((_estado)::text = ANY ((ARRAY['ACTIVO'::character varying, 'INACTIVO'::character varying])::text[]))",
          },
        ],
        exclusions: [],
        justCreated: false,
        withoutRowid: false,
        schema: 'hojas_ruta',
        name: 'hojas_ruta.etiquetas_participante_hr',
      }

      await queryRunner.createTable(new Table(datosTabla), true)
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
