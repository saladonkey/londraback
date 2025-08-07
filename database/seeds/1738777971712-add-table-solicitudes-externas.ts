import { MigrationInterface, QueryRunner, Table, TableOptions } from 'typeorm'

export class AddTableSolicitudesExternas1738777971712
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const tableInfo = await queryRunner.getTable(
      `documentos.solicitudes_externas_salida`
    )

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
            comment: 'Clave primaria de la tabla SolicitudesSalientes',
          },
          {
            isNullable: false,
            isGenerated: false,
            isPrimary: false,
            isUnique: true,
            isArray: false,
            length: '',
            zerofill: false,
            unsigned: false,
            name: 'id_transaction',
            type: 'character varying',
            comment: 'Identificador único de la solicitud',
          },
          {
            isNullable: false,
            isGenerated: false,
            isPrimary: false,
            isUnique: true,
            isArray: false,
            length: '',
            zerofill: false,
            unsigned: false,
            name: 'id_documento',
            type: 'bigint',
            comment: 'Identificador único del documento',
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
            name: 'estado_solicitud',
            type: 'character varying',
            comment:
              'Estado de la solicitud que se esta enviando a otra entidad',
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
            name: 'datos_envio',
            type: 'jsonb',
            comment: 'Datos de la solicitud',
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
            name: 'respuesta',
            type: 'jsonb',
            comment: 'Respuesta de la solicitud',
          },
        ],
        indices: [],
        foreignKeys: [
          {
            columnNames: ['id_documento'],
            referencedColumnNames: ['id'],
            name: 'FK_4941005982b90c28df157f4c7c4',
            referencedSchema: 'documentos',
            referencedTableName: 'documentos.documentos',
            onDelete: 'NO ACTION',
            onUpdate: 'NO ACTION',
          },
        ],
        uniques: [
          {
            columnNames: ['id_transaction'],
            name: 'UQ_cc991976fdad0e405d7fa598658',
          },
          {
            columnNames: ['id_documento'],
            name: 'REL_4941005982b90c28df157f4c7c',
          },
        ],
        checks: [
          {
            columnNames: ['_estado'],
            name: 'CHK_a17964542a94789275cf4c1c9a',
            expression:
              "((_estado)::text = ANY ((ARRAY['ACTIVO'::character varying, 'INACTIVO'::character varying])::text[]))",
          },
        ],
        exclusions: [],
        justCreated: false,
        withoutRowid: false,
        schema: 'documentos',
        name: 'documentos.solicitudes_externas_salida',
      }

      await queryRunner.createTable(new Table(datosTabla), true)
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
