import { ComponentesEjs } from 'src/application/admin/plantillas/entity'
import { USUARIO_SISTEMA } from 'src/common/constants'
import { MigrationInterface, QueryRunner } from 'typeorm'

export class UpdateCompAsuntoVersion1740490034632
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const componente = {
      etiqueta: 'asunto',
      contenido: `<style>
  .asunto {
    width: 100%;
  }
  .asunto th,
  .asunto td {
    text-align: left;
  }
  .asunto .titulo {
    width: 70px;
    vertical-align: top;
  }
  .asunto .valor {
    font-weight: normal;
  }
  @media only screen and (max-width: 768px) {
    .asunto th,
    .asunto td {
      display: block;
      width: 100%;
    }
  }
</style>

<% if(!config.ocultarEnPdf) { %>
<table class="item-componente asunto">
  <tbody>
      <tr>
      <th class="titulo">Asunto:</th>
      <td class="valor"><%= value || '' %></td>
      </tr>
  </tbody>
</table>
<% } else { %>
<div class="item-componente asunto-invisible">
  <div class="alert-informativo">
    <div class="icon-info"></div>
    <p>Esta información NO será visible en el PDF del documento final.</p>
  </div>

  <table style="width: 100%">
    <tbody>
      <tr>
        <th class="titulo">Asunto:</th>
        <td class="valor"><%= value || '' %></td>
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
