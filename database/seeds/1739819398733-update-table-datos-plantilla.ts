import { EstadoPlantillaDocumento } from '../../src/application/correspondencia/documentos/constant'
import { DatosPlantillaDocumentoDto } from '../../src/application/correspondencia/documentos/dto'
import { PlantillaDocumento } from '../../src/application/correspondencia/documentos/entity'
import { USUARIO_SISTEMA } from '../../src/common/constants'
import { MigrationInterface, QueryRunner, TableUnique } from 'typeorm'

export class UpdateTableDatosPlantilla1739819398733
  implements MigrationInterface
{
  /**
   *
   * @param queryRunner CENTRALIZAMOS LA INFORMACIÓN EN LA TABLA PARA MANTENER UNA VERSIÓN DE LOS COMPONENTES DE LA PLANTILLA INCLUYENDO EL CONTENIDO EJS
   * LOS DATOS QUE TENGAN EL MISMO HASH EN LA TABLA DATOS_PLANTILLA_DOCUMENTO LOS ELIMINAMOS SOLO DEJAMOS UNO Y SE LO AGREGAMOS A TODOS LOS DOCUMENTOS QUE EXISTAN
   */
  public async up(queryRunner: QueryRunner): Promise<void> {
    const datosPlantilla = await queryRunner.query(
      `SELECT hash_datos_plantilla, id, id_plantilla, datos_plantilla FROM documentos.datos_plantilla_documento`
    )

    const hashDatosPlantilla = datosPlantilla
      .sort((a, b) => a.id - b.id)
      .map((d) => d.hash_datos_plantilla)
    const hashUnicos = [...new Set(hashDatosPlantilla)]

    const datosRegistrados: {
      idPlantilla: number
      hashDatosPlantilla: string
    }[] = []

    for (const hash of hashUnicos) {
      const datos = datosPlantilla.filter(
        (d) => d.hash_datos_plantilla === hash
      )

      const plantilla = await queryRunner.query(
        `SELECT * FROM administracion.plantillas WHERE id = $1`,
        [datos[0].id_plantilla]
      )
      let currentVersion = plantilla[0].version

      if (
        datosRegistrados.some((d) => d.idPlantilla === datos[0].id_plantilla)
      ) {
        currentVersion += 1
      }

      const idDatos = datos.map((d) => d.id)
      const idDatosEliminar = idDatos.slice(1)

      if (idDatosEliminar.length > 0) {
        // ELIMINAMOS LOS DATOS QUE TENGAN EL MISMO CONTENIDO
        await queryRunner.query(
          `UPDATE documentos.documentos SET id_plantilla_documento = $1 WHERE id_plantilla_documento IN (${idDatosEliminar.join(',')})`,
          [idDatos[0]]
        )
        await queryRunner.query(
          `DELETE FROM documentos.datos_plantilla_documento WHERE id IN (${idDatosEliminar.join(',')})`
        )
      }

      if (currentVersion !== plantilla[0].version) {
        await queryRunner.query(
          `UPDATE administracion.plantillas SET version = $1 WHERE id = $2`,
          [currentVersion, datos[0].id_plantilla]
        )
      }

      const newComponentes: any[] = []
      for (const componente of datos[0].datos_plantilla.componentes) {
        const ejsComponente = await queryRunner.query(
          `SELECT * FROM administracion.componentes_ejs WHERE id_componente = $1 AND version = $2`,
          [componente.componente.idComponente, 1]
        )

        // convertimos a una cadena de texto limpia
        const contenidoEjs = ejsComponente[0]?.contenido || ''
        const contenidoEjsLimpio = contenidoEjs?.replace(/(\r\n|\n|\r)/gm, '')

        newComponentes.push({
          ...componente,
          componente: {
            ...componente.componente,
            contenidoEJS: contenidoEjsLimpio,
          },
        })
      }

      const newDatosPlantilla = {
        ...datos[0].datos_plantilla,
        componentes: newComponentes,
      }

      // ACTUALIZAMOS LA VERSION Y LOS COMPONENTES DE LA PLANTILLA
      await queryRunner.query(
        `UPDATE documentos.datos_plantilla_documento SET version = $1, datos_plantilla = $2 WHERE id = $3`,
        [currentVersion, newDatosPlantilla, datos[0].id]
      )

      datosRegistrados.push({
        idPlantilla: datos[0].id_plantilla,
        hashDatosPlantilla: datos[0].hash_datos_plantilla,
      })
    }

    // #region REGISTRAR DATOS DE PLANTILLAS EN LA TABLA DATOS_PLANTILLA_DOCUMENTO
    // Obtener todas las plantillas con sus componentes
    const plantillasResult = await queryRunner.query(
      `SELECT
            "plantilla"."_estado" AS "plantilla__estado",
            "plantilla"."id" AS "plantilla_id",
            "plantilla"."param_tipo_plantilla" AS "plantilla_param_tipo_plantilla",
            "plantilla"."nombre" AS "plantilla_nombre",
            "plantilla"."sigla" AS "plantilla_sigla",
            "plantilla"."version" AS "plantilla_version",
            "plantilla"."param_validez_legal" AS "plantilla_param_validez_legal",
            "plantilla"."multiples_para" AS "plantilla_multiples_para",
            "plantilla"."hash_datos_plantilla" AS "plantilla_hash_datos_plantilla",
            "plantilla"."config_pagina" AS "plantilla_config_pagina",
            "componentePlantillaList"."_estado" AS "componentePlantillaList__estado",
            "componentePlantillaList"."id" AS "componentePlantillaList_id",
            "componentePlantillaList"."id_componente" AS "componentePlantillaList_id_componente",
            "componentePlantillaList"."posicion" AS "componentePlantillaList_posicion",
            "componentePlantillaList"."config" AS "componentePlantillaList_config",
            "componente"."id" AS "componente_id",
            "componente"."etiqueta" AS "componente_etiqueta",
            "componente"."nombre" AS "componente_nombre",
            "componente"."valor_ejemplo" AS "componente_valor_ejemplo",
            "componente"."valor_inicial" AS "componente_valor_inicial",
            "componente"."config_inicial" AS "componente_config_inicial",
            "componente"."unico" AS "componente_unico"
        FROM
            "administracion"."plantillas" AS "plantilla"
        LEFT JOIN "administracion"."componentes_plantillas" AS "componentePlantillaList"
            ON "componentePlantillaList"."id_plantilla" = "plantilla"."id"
            AND "componentePlantillaList"."_estado" = 'ACTIVO'
        LEFT JOIN "administracion"."componentes" AS "componente"
            ON "componente"."id" = "componentePlantillaList"."id_componente"
            AND "componente"."_estado" = 'ACTIVO'`
    )

    // Agrupar resultados por plantilla
    const plantillasAgrupadas = plantillasResult.reduce((acc, row) => {
      const plantillaId = row.plantilla_id

      if (!acc[plantillaId]) {
        acc[plantillaId] = {
          ...row,
          componentes: [],
        }
      }

      if (row.componentePlantillaList_id) {
        acc[plantillaId].componentes.push({
          id: row.componentePlantillaList_id,
          config: row.componentePlantillaList_config,
          posicion: row.componentePlantillaList_posicion,
          componente: {
            etiqueta: row.componente_etiqueta,
            nombre: row.componente_nombre,
            unico: row.componente_unico,
            idComponente: row.componente_id,
            valorInicial: row.componente_valor_inicial,
            valorEjemplo: row.componente_valor_ejemplo,
          },
        })
      }

      return acc
    }, {})

    const plantillas: any[] = Object.values(plantillasAgrupadas)

    for (const plantilla of plantillas) {
      const datos = await queryRunner.query(
        `SELECT * FROM documentos.datos_plantilla_documento WHERE id_plantilla = $1`,
        [plantilla.plantilla_id]
      )

      const newComponentes: any[] = []
      for (const compo of plantilla.componentes) {
        const ejsComponente = await queryRunner.query(
          `SELECT * FROM administracion.componentes_ejs WHERE id_componente = $1 AND version = $2`,
          [compo.componente.idComponente, plantilla.plantilla_version]
        )

        // convertimos a una cadena de texto limpia
        const contenidoEjs = ejsComponente[0]?.contenido || ''
        const contenidoEjsLimpio = contenidoEjs?.replace(/(\r\n|\n|\r)/gm, '')

        newComponentes.push({
          ...compo,
          componente: {
            ...compo.componente,
            contenidoEJS: contenidoEjsLimpio,
          },
        })
      }

      if (!datos.length) {
        const datosPlantilla: DatosPlantillaDocumentoDto = {
          id: plantilla.plantilla_id,
          nombre: plantilla.plantilla_nombre,
          sigla: plantilla.plantilla_sigla,
          tipo: plantilla.plantilla_param_tipo_plantilla,
          validezLegal: plantilla.plantilla_param_validez_legal,
          estado: plantilla.plantilla__estado,
          multiplesPara: plantilla.plantilla_multiples_para,
          componentes: newComponentes.sort((a, b) => a.posicion - b.posicion),
          configPagina: plantilla.plantilla_config_pagina,
          version: plantilla.plantilla_version,
        }
        await queryRunner.manager.save(
          new PlantillaDocumento({
            datosPlantilla: datosPlantilla,
            idPlantilla: plantilla.plantilla_id,
            usuarioCreacion: USUARIO_SISTEMA,
            transaccion: 'SEEDS',
            estado: EstadoPlantillaDocumento.ACTIVO,
            hashDatosPlantilla: plantilla.plantilla_hash_datos_plantilla,
            version: datosPlantilla.version,
          })
        )
      }
    }

    // EN LA TABLA DATOS_PLANTILLA_DOCUMENTO agregamos la restricción para que la columna id_plantilla sea única con la columna version
    const createUnique = await queryRunner.getTable(
      `documentos.datos_plantilla_documento`
    )
    if (createUnique) {
      const unique = createUnique.uniques.find((u) =>
        u.columnNames.includes('id_plantilla')
      )
      if (!unique) {
        await queryRunner.createUniqueConstraint(
          `documentos.datos_plantilla_documento`,
          new TableUnique({
            columnNames: ['id_plantilla', 'version'],
            name: `UQ_ID_PLANTILLA_VERSION`,
          })
        )
      }
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
