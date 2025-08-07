import { MigrationInterface, QueryRunner, Table, TableOptions } from 'typeorm'

export class AddTableReferenciaDocExterno1731943438100
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1ro - Crear la base desde cero con npm run setup
    // 2do - Crear una migracion y obtener la información de la tabla imprimiendo el siguiente mensaje:
    const tableInfo = await queryRunner.getTable(
      'documentos.referencias_doc_externo'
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
            name: 'id_documento',
            type: 'bigint',
          },
          {
            isNullable: false,
            isGenerated: false,
            isPrimary: false,
            isUnique: false,
            isArray: false,
            length: '36',
            zerofill: false,
            unsigned: false,
            name: 'id_documento_externo',
            type: 'character varying',
            comment:
              'Identificador único del documento externo (bigint o UUID)',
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
            name: 'fecha_documento_externo',
            type: 'timestamp without time zone',
            comment: 'fecha del cite del documento externo',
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
            name: 'cite_documento_externo',
            type: 'character varying',
            comment: 'Cite del documento externo',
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
            name: 'asunto_documento_externo',
            type: 'character varying',
            comment: 'Asunto del documento externo',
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
            name: 'sistema',
            type: 'character varying',
            comment: 'Nombre del sistema externo',
          },
        ],
        indices: [],
        foreignKeys: [
          {
            columnNames: ['id_documento'],
            referencedColumnNames: ['id'],
            name: 'FK_d6a1e0b11b8fd60cc82ba3a1230',
            referencedSchema: 'documentos',
            referencedTableName: 'documentos.documentos',
            onDelete: 'NO ACTION',
            onUpdate: 'NO ACTION',
          },
        ],
        uniques: [
          {
            columnNames: ['id_documento', 'id_documento_externo'],
            name: 'uk_referencia_doc_externo',
          },
        ],
        checks: [
          {
            columnNames: ['_estado'],
            name: 'CHK_estado',
            expression:
              "((_estado)::text = ANY ((ARRAY['ACTIVO'::character varying, 'INACTIVO'::character varying])::text[]))",
          },
          {
            columnNames: ['sistema'],
            name: 'CHK_sistema',
            expression:
              "((sistema)::text = ANY ((ARRAY['plantillas'::character varying, 'aprobaciones'::character varying])::text[]))",
          },
        ],
        exclusions: [],
        justCreated: false,
        withoutRowid: false,
        schema: 'documentos',
        name: 'documentos.referencias_doc_externo',
      }

      await queryRunner.createTable(new Table(datosTabla), true)
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
