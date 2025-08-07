import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm'

export class AddColumnsSolicitudesEntrada1739455689350
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable(
      'documentos.solicitudes_externas_entrada'
    )

    if (!table) return

    const columns = [
      {
        name: 'cite_hr',
        type: 'varchar',
        isNullable: true,
        comment: 'CITE de la hoja de ruta que se creo internamente',
      },
      {
        name: 'remitente',
        type: 'varchar',
        isNullable: true,
        comment:
          'Nombre del remitente de la hoja de ruta (Institución o persona)',
      },
      {
        name: 'origen_entrada',
        type: 'varchar',
        isNullable: true,
        comment: 'Origen de la entrada de la solicitud',
      },
      {
        name: 'esta_con',
        type: 'jsonb',
        isNullable: true,
        comment:
          'Indica con que participante se encuentra la hoja de ruta actualmente.',
      },
    ]

    for (const column of columns) {
      const existColumn = table.columns.find((c) => c.name === column.name)
      if (!existColumn) {
        await queryRunner.addColumn(
          'documentos.solicitudes_externas_entrada',
          new TableColumn(column)
        )
      }
    }

    // AGREGAMOS LOS DATOS FALTANTES A LAS COLUMNAS NUEVAS PARA LOS DATOS QUE YA EXISTÍAN
    const hojasRutaExternasEntrantes = await queryRunner.query(`
        select 
            solicitudesExternasEntrada.id as idSolicitudExterna,
            hr.id as hr,
            hr.esta_con as estaConActual,
            hr.origen as origen,
            hr.remitente as remitente,
            chr2.cite as cite,
            participante.id as participanteId,
            participante."_fecha_creacion" as participanteFechaCreacion,
            participante.derivado_a as derivadoA,
            participante.derivado_por as derivadoPor
        from documentos.solicitudes_externas_entrada solicitudesExternasEntrada
        inner join 
          hojas_ruta.hojas_ruta hr on
	        solicitudesExternasEntrada.id_hoja_ruta = hr.id
        inner join 
            hojas_ruta.cite_hoja_ruta chr2 on hr.id_cite = chr2.id
        inner join 
            hojas_ruta.participantes_hojas_ruta participante 
            on hr.id = participante.id_hoja_ruta and participante.esta_conmigo = true;
      `)

    if (hojasRutaExternasEntrantes.length > 0) {
      for (const hojaRuta of hojasRutaExternasEntrantes) {
        const {
          idsolicitudexterna,
          estaconactual,
          origen,
          cite,
          remitente,
          participantefechacreacion,
          derivadoa,
          derivadopor,
        } = hojaRuta

        const estaCon = {
          ...estaconactual,
          fechaAsignacion: participantefechacreacion,
          proveido: derivadoa?.proveido || derivadopor?.proveido || '',
        }

        const estaConJson = JSON.stringify(estaCon)

        await queryRunner.query(
          `UPDATE
                documentos.solicitudes_externas_entrada
            SET
                cite_hr = $1,
                remitente = $2,
                origen_entrada = $3,
                esta_con = $4
            WHERE
                id = $5;
            `,
          [cite, remitente, origen, estaConJson, idsolicitudexterna]
        )
      }
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
