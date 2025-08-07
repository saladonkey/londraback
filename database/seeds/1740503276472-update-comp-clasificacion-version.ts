import { ComponentesEjs } from 'src/application/admin/plantillas/entity'
import { USUARIO_SISTEMA } from 'src/common/constants'
import { MigrationInterface, QueryRunner } from 'typeorm'

export class UpdateCompClasificacionVersion1740503276472
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const componente = {
      etiqueta: 'clasificacion',
      contenido: `<% if(!config.ocultarEnPdf) { %>
<table class="clasificacion item-componente" style="width: 100%">
  <tbody>
    <tr>
      <th class="titulo-encabezado">Clasificación:</th>
      <td><%= value || '' %></td>
    </tr>
  </tbody>
</table>
<% } else { %>
<div class="item-componente clasificacion-invisible">
  <div class="alert-informativo">
    <div class="icon-info"></div>
    <p>Esta información NO será visible en el PDF del documento final.</p>
  </div>

  <table style="width: 100%">
    <tbody>
      <tr>
        <th class="titulo-encabezado">Clasificación:</th>
        <td><%= value || '' %></td>
      </tr>
    </tbody>
  </table>
</div>
<% } %>`,
    }

    // buscamos le componente en la tabla componentes
    const compResult = await queryRunner.query(
      `SELECT * FROM administracion.componentes WHERE etiqueta = '${componente.etiqueta}'`
    )

    await queryRunner.manager.save(
      new ComponentesEjs({
        idComponente: compResult[0].id,
        contenido: componente.contenido,
        version: 2,
        usuarioCreacion: USUARIO_SISTEMA,
        transaccion: 'SEEDS',
        estado: 'ACTIVO',
      })
    )
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
