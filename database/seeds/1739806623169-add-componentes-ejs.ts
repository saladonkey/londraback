import { ComponentesEjs } from 'src/application/admin/plantillas/entity'
import { USUARIO_SISTEMA } from 'src/common/constants'
import { MigrationInterface, QueryRunner } from 'typeorm'

export class AddComponentesEjs1739806623169 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const componentes = [
      {
        // anulacion-documento.ejs
        etiqueta: 'anulacionDocumento',
        contenido: `<% if(value.items.length > 0) { %>
            <table class="anulacion-documento item-componente" style="width: 100%">
                <tbody>
                <tr>
                    <th class="titulo-encabezado">Documentos a anular:</th>
                    <td>
                        <% value.items.forEach((doc, index) => { %>
                            <% if (value.generarPdf === true) { %>
                                <span><%= doc.cite %></span><% if (index < value.items.length - 1) { %>,<% } %>
                            <% } else { %>
                                <ul>
                                    <li>
                                        <a href="<%= process.env.URL_FRONTEND %>admin/documentos/<%= doc.idDocumento %>" target="_blank"><%= doc.cite %></a>
                                    </li>
                                </ul>
                            <% } %>
                        <% }); %>
                    </td>
                </tr>
                </tbody>
            </table>
        <% } %>`,
      },
      {
        // ARCHIVO-ADJUNTO.ejs
        etiqueta: 'archivoAdjunto',
        contenido: `<div class="archivo-adjunto">
            <h3><%- config.titulo %></h3>
            <ul class="item-componente">
                <% value.archivos.forEach((item, index) => { %>
                <li key="<%= index %>">
                    <% if (value.generarPdf === true) { %>
                        <span><%= item.nombreOriginal %></span>
                    <% } else { %>
                        <a href="<%= process.env.URL_FRONTEND %>admin/adjuntos/<%= item.nombreUUID %>" target="_blank"><%= item.nombreOriginal %></a>
                    <% } %>
                </li>
                <% }) %>

                <!-- <% if(value.archivos.length === 0) { %>
                    <li>
                        <p>
                            No hay archivos adjuntos.
                        </p>
                    </li>
                <% } %> -->
            </ul>
        </div>`,
      },
      {
        // asunto.ejs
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
        <table class="item-componente asunto">
            <tbody>
                <tr>
                <th class="titulo">Asunto:</th>
                <td class="valor"><%= value || '' %></td>
                </tr>
            </tbody>
        </table>
        `,
      },
      {
        etiqueta: 'cite',
        contenido: `<div class="cite item-componente" style="width: 100%; display: -webkit-box; justify-content: space-between; align-items: flex-start; -webkit-box-pack: justify; -webkit-align-items: flex-start;">
            <div style="text-align: left; width: 80%">
                <% if (config.cite) { %>
                    <p style="margin-bottom: 0; margin-top: 0;"><strong>CITE:</strong></p>
                    <p style="margin-top: 0; width: 100%; word-break: break-all; overflow-wrap: anywhere;" class="<%= value.cite === '[CITE_DOCUMENTO]' ? 'cabecera-documento-color' : '' %>"><%= value.cite || '' %></p>
                <% } %>
                <% if (config.hojaRuta) { %>
                    <p style="margin-bottom: 0; width: 100%"><strong>HOJA DE RUTA:</strong></p>
                    <p style="margin-top: 0; width: 100%; word-break: break-all; overflow-wrap: anywhere;" class="<%= value.hojaRuta === '[CITE_HOJA_RUTA]' ? 'cabecera-documento-color' : '' %>"><%= value.hojaRuta || '' %></p>
                <% } %>
                <% if (config.fecha) { %>
                    <p style="margin-bottom: 0; width: 100%"><strong>FECHA:</strong></p>
                    <p style="margin-top: 0; width: 100%" class="<%= value.fecha === '[FECHA]' ? 'cabecera-documento-color' : '' %>"><%= value.fecha || '' %></p>
                <% } %>
            </div>
            <div style="text-align: right; display: -webkit-flex; flex-direction: column; align-items: center; ">
                <!-- <% if (config.fecha) { %>
                    <p style="margin-bottom: 0; margin-top: 0; text-align: center;"><%= value.fecha || '' %></p>
                <% } %> -->
                <% if (config.codigo) { %>
                    <div style="display: flex; flex-direction: column; align-items: center;">
                        <img style="width: 100px; margin-bottom: 0; margin-top: 0;" src="<%= value.codigoQR %>" alt="Código qr documento">
                        <p style="margin-bottom: 0; margin-top: 8px; text-align: center" class="<%= value.codigo === '[CÓDIGO]' ? 'cabecera-documento-color' : '' %>"><%= value.codigo || '' %></p>
                    </div>
                <% } %>
            </div>
        </div>
        `,
      },
      {
        etiqueta: 'clasificacion',
        contenido: `<table class="clasificacion item-componente" style="width: 100%">
        <tbody>
        <tr>
            <th class="titulo-encabezado">Clasificación:</th>
            <td><%= value || '' %></td>
        </tr>
        </tbody>
        </table>`,
      },
      {
        etiqueta: 'conCopiaArchivo',
        contenido: `<div class="con-copia-archivo item-componente">
            <p style="margin: 0"><%= value.mosca %></p>
            <p style="margin: 0">Cc.: archivo</p>
        </div>`,
      },
      {
        etiqueta: 'contenidoHTML',
        contenido: `<h3><%- config.titulo %></h3>
            <div class="ck ck-content ck-editor__editable ck-editor__editable_inline item-componente">
                <%- value %>
            </div>`,
      },
      {
        etiqueta: 'derivacionAutomatica',
        contenido: `<% if (value.derivarA.length > 0) { %>
<style>
  .derivacion-automatica {
    overflow-x: auto;
    margin-bottom: 8px;
  }
  .derivacion-automatica table {
    margin-bottom: 8px;
  }
  .derivacion-automatica table:last-child {
    margin-bottom: 0;
  }
  .derivacion-automatica table {
    width: 100%;
    border-radius: 12px;
    border: solid var(--title-bordercolor) 1px;
  }
  .derivacion-automatica th {
    border-top-left-radius: 12px;
    border-top-right-radius: 12px;
    background-color: var(--title-bgcolor);
  }
  .derivacion-automatica th,
  .derivacion-automatica td {
    padding: 8px;
    text-align: left;
    vertical-align: top;
  }
  .derivacion-automatica div.titulo {
    font-weight: 600;
  }
  .derivacion-automatica div.valor {
    font-weight: normal;
  }
  @media only screen and (max-width: 768px) {
    .derivacion-automatica th,
    .derivacion-automatica td {
      display: block;
      width: 100%;
    }
  }
  .derivacion-automatica .toggle-button {
    cursor: pointer;
    display: inline-block;
    text-decoration: none;
  }
  .derivacion-automatica .toggle-button:hover {
    text-decoration: underline;
  }
  .derivacion-automatica .expandable-content {
    min-height: 0px;
    height: 0px;
    overflow: hidden;
    transition: height 300ms cubic-bezier(0.4, 0, 0.2, 1) 0ms;
    -webkit-transition: height 300ms cubic-bezier(0.4, 0, 0.2, 1) 0ms;
    transition-duration: 300ms;
    visibility: hidden;
  }
  .derivacion-automatica input[type="checkbox"]:checked ~ .expandable-content {
    height: auto;
    overflow: visible;
    visibility: visible;
  }
</style>

<div class="derivacion-automatica item-componente">
  <div>
    Derivación automática de <strong>hoja de ruta</strong> &#8226; <label class="toggle-button" for="toggle">Ver detalle</label>
  </div>
  <input type="checkbox" id="toggle" style="display:none;" />
  <div class="expandable-content">
    <div class="alert-informativo" style="margin-top: 4px;">
      <div class="icon-info"></div>
      <p>
        La <strong>hoja de ruta</strong> a la que pertenece este
        documento <strong>será derivada automáticamente</strong> a
        los siguientes destinatarios después de que este documento
        haya sido revisado y aprobado por todos los participantes
        del proceso de aprobación.
      </p>
    </div>
    <% value.derivarA.forEach((item, index) => { %>
    <table cellspacing="0" cellpadding="0">
      <tbody>
          <tr>
            <th colspan="3" align="left">
              <div class="valor">Hoja de ruta <%= item.tipoDerivacion %></div>
            </th>
          </tr>
          <tr>
          <td>
            <div>
              <div class="titulo">Se derivará a</div>
              <div class="valor"><%= item.destinatario.nombre %></div>
              <div class="valor"><%= item.destinatario.cargo %></div>
            </div>
          </td>
          <td width="140px">
            <div>
              <div class="titulo">Prioridad</div>
              <div class="valor"><%= item.prioridad %></div>
            </div>
          </td>
          <td width="140px">
            <div>
              <div class="titulo">Plazo de atención</div>
              <div class="valor"><%= item.plazoAtencion %></div>
            </div>
          </td>
        </tr>
        <tr>
          <td colspan="3">
            <div>
              <div class="titulo">Proveído</div>
              <div class="valor"><%= item.proveido %></div>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
    <% }); %>
  </div>
</div>
<% } %>`,
      },
      {
        etiqueta: 'documentoMasivo',
        contenido: `<!-- Si tiene más de un PARA se muestra un mensaje informativo -->
<% if (config.para && value.para?.length > 1) { %>
    <div class="documento-masivo item-componente">
        <% if (!value.generarPDF) { %>
            <div class="alert-informativo">
                <div class="icon-info"></div>
                <p>Se creará un <strong>documento</strong> con su respectiva <strong>hoja de ruta</strong> por cada participante de tipo <strong>Para</strong> definido en este apartado.</p>
            </div>
        <% } %>
    
        <table style="width: 100%;">
            <tbody>
            <% if (config.para && value.para?.length > 0) { %>
                <tr>
                    <th class="titulo-documento-masivo">
                        Para:
                    </th>
                    <td style="width: 100%">
                        <% value.para.forEach((item, index) => { %>
                            <div class="item-container">
                                <div class="item-info">
                                    <div class="item-documento-masivo">
                                        <p class="item-flujo-documento-masivo">
                                            <%= item.nombre %>
                                        </p>
                                    </div>
                                    <p style="font-size: 14px; margin: 0;">
                                        <%= item.titulo %> <% if (item.cargoInterino) { %> (AI) <% } %>
                                    </p>
                                </div>
                            </div>
                        <% }); %>
    
                    </td>
                </tr>
            <% } %>
    
            <% if (config.via && value.via?.length > 0) { %>
                <tr>
                    <th class="titulo-documento-masivo">
                        Vía:
                    </th>
                    <td style="width: 100%">
                        <% value.via.forEach((item, index) => { %>
                            <div class="item-container">
                                <div class="item-info">
                                    <div class="item-documento-masivo">
                                        <p class="item-flujo-documento-masivo">
                                            <%= item.nombre %>
                                        </p>
                                    </div>
                                    <p style="font-size: 14px; margin: 0;">
                                        <%= item.titulo %> <% if (item.cargoInterino) { %> (AI) <% } %>
                                    </p>
                                </div>
                            </div>
                        <% }); %>
                    </td>
                </tr>
            <% } %>
    
            <% if (config.de && value.de?.length > 0) { %>
                <tr>
                    <th class="titulo-documento-masivo">
                        De:
                    </th>
                    <td style="width: 100%">
                        <% value.de.forEach((item, index) => { %>
                            <div class="item-container">
                                <div class="item-info">
                                    <div class="item-documento-masivo">
                                        <p class="item-flujo-documento-masivo">
                                            <%= item.nombre %>
                                        </p>
                                    </div>
                                    <p style="font-size: 14px; margin: 0;">
                                        <%= item.titulo %> <% if (item.cargoInterino) { %> (AI) <% } %>
                                    </p>
                                </div>
                            </div>
                        <% }); %>
                    </td>
                </tr>
            <% } %>
            </tbody>
        </table>
    </div>    
<% } %>

<!-- Si tiene un único PARA se muestra como el estilo de flujo-aprobación -->
<% if (config.para && value.para?.length === 1) { %>
    <table class="flujo-aprobacion item-componente" style="width: 100%;">
        <tbody>
        <% if (config.para && value.para?.length > 0) { %>
            <tr>
                <th class="titulo-documento-masivo">
                    Para:
                </th>
                <td style="width: 100%">
                    <% value.para.forEach((item, index) => { %>
                        <div class="item-container">
                            <div class="item-info">
                                <div class="item-documento-masivo">
                                    <p class="item-flujo-documento-masivo">
                                        <%= item.nombre %>
                                    </p>
                                </div>
                                <p style="font-size: 14px; margin: 0;">
                                    <%= item.titulo %> <% if (item.cargoInterino) { %> (AI) <% } %>
                                </p>
                            </div>
                        </div>
                    <% }); %>

                </td>
            </tr>
        <% } %>

        <% if (config.via && value.via?.length > 0) { %>
            <tr>
                <th class="titulo-documento-masivo">
                    Vía:
                </th>
                <td style="width: 100%">
                    <% value.via.forEach((item, index) => { %>
                        <div class="item-container">
                            <div class="item-info">
                                <div class="item-documento-masivo">
                                    <p class="item-flujo-documento-masivo">
                                        <%= item.nombre %>
                                    </p>
                                </div>
                                <p style="font-size: 14px; margin: 0;">
                                    <%= item.titulo %> <% if (item.cargoInterino) { %> (AI) <% } %>
                                </p>
                            </div>
                        </div>
                    <% }); %>
                </td>
            </tr>
        <% } %>

        <% if (config.de && value.de?.length > 0) { %>
            <tr>
                <th class="titulo-documento-masivo">
                    De:
                </th>
                <td style="width: 100%">
                    <% value.de.forEach((item, index) => { %>
                        <div class="item-container">
                            <div class="item-info">
                                <div class="item-documento-masivo">
                                    <p class="item-flujo-documento-masivo">
                                        <%= item.nombre %>
                                    </p>
                                </div>
                                <p style="font-size: 14px; margin: 0;">
                                    <%= item.titulo %> <% if (item.cargoInterino) { %> (AI) <% } %>
                                </p>
                            </div>
                        </div>
                    <% }); %>
                </td>
            </tr>
        <% } %>
        </tbody>
    </table>
<% } %>`,
      },
      {
        etiqueta: 'documentoPrincipal',
        contenido: `<div class="item-componente">
    <%= value.documentoPrincipal %>
</div>`,
      },
      {
        etiqueta: 'flujoAprobacion',
        contenido: `<table class="flujo-aprobacion item-componente" style="width: 100%;">
    <tbody>
    <% if (config.para) { %>
        <tr>
            <th class="titulo-flujo-derivacion">
                Para:
            </th>
            <td style="width: 100%">
                <% value.para.forEach((item, index) => { %>
                    <div class="item-container">
                        <div class="item-info">
                            <div class="item-aprobacion">
                                <p class="item-flujo-derivacion">
                                    <%= item.nombre %>
                                    <% if (item.aprobacion) { %>
                                        <div class="aprobacion-check"></div>
                                    <% } %>
                                    <%
                                        let claseFirma = item.firmado ? 'firma-check' : 'firma-check-no-firma';
                                        let claseCiudadania = item.firmado ? 'aprobacion-ciudadania-check' : 'aprobacion-ciudadania-check-no-firma';
                                    %>      
                                    <% if (item.tipoFirma === 'FIRMA_DIGITAL') { %>
                                        <div class="<%= claseFirma %>"></div>
                                    <% } %>
                                    
                                    <% if (item.tipoFirma === 'CIUDADANIA_DIGITAL') { %>
                                        <div class="<%= claseCiudadania %>"></div>
                                    <% } %>
                                </p>
                            </div>
                            <p style="font-size: 14px; margin: 0;">
                                <%= item.titulo %> <% if (item.cargoInterino) { %> (AI) <% } %>
                            </p>
                        </div>
                    </div>
                <% }); %>
            </td>
        </tr>
    <% } %>

    <% if (config.via && value.via.length > 0) { %>
        <tr>
            <th class="titulo-flujo-derivacion">
                Vía:
            </th>
            <td style="width: 100%">
                <% value.via.forEach((item, index) => { %>
                    <div class="item-container">
                        <div class="item-info">
                            <div class="item-aprobacion">
                                <p class="item-flujo-derivacion">
                                    <%= item.nombre %>
                                    <% if (item.aprobacion) { %>
                                        <div class="aprobacion-check"></div>
                                    <% } %>
                                    <%
                                        let claseFirma = item.firmado ? 'firma-check' : 'firma-check-no-firma';
                                        let claseCiudadania = item.firmado ? 'aprobacion-ciudadania-check' : 'aprobacion-ciudadania-check-no-firma';
                                    %>
                                    <% if (item.tipoFirma === 'FIRMA_DIGITAL') { %>
                                        <div class="<%= claseFirma %>"></div>
                                    <% } %>

                                    <% if (item.tipoFirma === 'CIUDADANIA_DIGITAL') { %>
                                        <div class="<%= claseCiudadania %>"></div>
                                    <% } %>
                                </p>
                            </div>
                            <p style="font-size: 14px; margin: 0;">
                                <%= item.titulo %> <% if (item.cargoInterino) { %> (AI) <% } %>
                            </p>
                        </div>
                    </div>
                <% }); %>
            </td>
        </tr>
    <% } %>

    <% if (config.de) { %>
        <tr>
            <th class="titulo-flujo-derivacion">
                De:
            </th>
            <td style="width: 100%">
                <% value.de.forEach((item, index) => { %>
                    <div class="item-container">
                        <div class="item-info">
                            <div class="item-aprobacion">
                                <p class="item-flujo-derivacion">
                                    <%= item.nombre %>
                                    <% if (item.esPropietario) { %>
                                        <div class="propietario-doc"></div>
                                    <% } else if (item.aprobacion) { %>
                                        <div class="aprobacion-check"></div>
                                    <% } %>
                                    <%
                                        let claseFirma = item.firmado ? 'firma-check' : 'firma-check-no-firma';
                                        let claseCiudadania = item.firmado ? 'aprobacion-ciudadania-check' : 'aprobacion-ciudadania-check-no-firma';
                                    %>
                                    <% if (item.tipoFirma === 'FIRMA_DIGITAL') { %>
                                        <div class="<%= claseFirma %>"></div>
                                    <% } %>

                                    <% if (item.tipoFirma === 'CIUDADANIA_DIGITAL') { %>
                                        <div class="<%= claseCiudadania %>"></div>
                                    <% } %>
                                </p>
                            </div>
                            <p style="font-size: 14px; margin: 0;">
                                <%= item.titulo %> <% if (item.cargoInterino) { %> (AI) <% } %>
                            </p>
                        </div>
                    </div>
                <% }); %>
            </td>
        </tr>
    <% } %>
    </tbody>
</table>
`,
      },
      {
        etiqueta: 'flujoAprobacionInvisible',
        contenido: `
<div class="flujo-aprobacion-invisible item-componente">
    <div class="alert-informativo">
        <div class="icon-info"></div>
        <p>Esta información NO será visible en el PDF del documento final.</p>
    </div>

    <table style="width: 100%;">
        <tbody>
        <% if (config.para) { %>
            <tr>
                <th class="titulo-flujo-derivacion">
                    Para:
                </th>
                <td style="width: 100%">
                    <% value.para.forEach((item, index) => { %>
                        <div class="item-container">
                            <div class="item-info">
                                <div class="item-aprobacion">
                                    <p class="item-flujo-derivacion">
                                        <%= item.nombre %>
                                        <% if (item.aprobacion) { %>
                                            <div class="aprobacion-check"></div>
                                        <% } %>
                                        <%
                                            let claseFirma = item.firmado ? 'firma-check' : 'firma-check-no-firma';
                                            let claseCiudadania = item.firmado ? 'aprobacion-ciudadania-check' : 'aprobacion-ciudadania-check-no-firma';
                                        %>      
                                        <% if (item.tipoFirma === 'FIRMA_DIGITAL') { %>
                                            <div class="<%= claseFirma %>"></div>
                                        <% } %>
                                        
                                        <% if (item.tipoFirma === 'CIUDADANIA_DIGITAL') { %>
                                            <div class="<%= claseCiudadania %>"></div>
                                        <% } %>
                                    </p>
                                </div>
                                <p style="font-size: 14px; margin: 0;">
                                    <%= item.titulo %> <% if (item.cargoInterino) { %> (AI) <% } %>
                                </p>
                            </div>
                        </div>
                    <% }); %>

                </td>
            </tr>
        <% } %>

        <% if (config.via && value.via.length > 0) { %>
            <tr>
                <th class="titulo-flujo-derivacion">
                    Vía:
                </th>
                <td style="width: 100%">
                    <% value.via.forEach((item, index) => { %>
                        <div class="item-container">
                            <div class="item-info">
                                <div class="item-aprobacion">
                                    <p class="item-flujo-derivacion">
                                        <%= item.nombre %>
                                        <% if (item.aprobacion) { %>
                                            <div class="aprobacion-check"></div>
                                        <% } %>
                                        <%
                                            let claseFirma = item.firmado ? 'firma-check' : 'firma-check-no-firma';
                                            let claseCiudadania = item.firmado ? 'aprobacion-ciudadania-check' : 'aprobacion-ciudadania-check-no-firma';
                                        %>
                                        <% if (item.tipoFirma === 'FIRMA_DIGITAL') { %>
                                            <div class="<%= claseFirma %>"></div>
                                        <% } %>

                                        <% if (item.tipoFirma === 'CIUDADANIA_DIGITAL') { %>
                                            <div class="<%= claseCiudadania %>"></div>
                                        <% } %>
                                    </p>
                                </div>
                                <p style="font-size: 14px; margin: 0;">
                                    <%= item.titulo %> <% if (item.cargoInterino) { %> (AI) <% } %>
                                </p>
                            </div>
                        </div>
                    <% }); %>
                </td>
            </tr>
        <% } %>

        <% if (config.de) { %>
            <tr>
                <th class="titulo-flujo-derivacion">
                    De:
                </th>
                <td style="width: 100%">
                    <% value.de.forEach((item, index) => { %>
                        <div class="item-container">
                            <div class="item-info">
                                <div class="item-aprobacion">
                                    <p class="item-flujo-derivacion">
                                        <%= item.nombre %>
                                        <% if (item.esPropietario) { %>
                                            <div class="propietario-doc"></div>
                                        <% } else if (item.aprobacion) { %>
                                            <div class="aprobacion-check"></div>
                                        <% } %>
                                        <%
                                            let claseFirma = item.firmado ? 'firma-check' : 'firma-check-no-firma';
                                            let claseCiudadania = item.firmado ? 'aprobacion-ciudadania-check' : 'aprobacion-ciudadania-check-no-firma';
                                        %>
                                        <% if (item.tipoFirma === 'FIRMA_DIGITAL') { %>
                                            <div class="<%= claseFirma %>"></div>
                                        <% } %>

                                        <% if (item.tipoFirma === 'CIUDADANIA_DIGITAL') { %>
                                            <div class="<%= claseCiudadania %>"></div>
                                        <% } %>
                                    </p>
                                </div>
                                <p style="font-size: 14px; margin: 0;">
                                    <%= item.titulo %> <% if (item.cargoInterino) { %> (AI) <% } %>
                                </p>
                            </div>
                        </div>
                    <% }); %>
                </td>
            </tr>
        <% } %>
        </tbody>
    </table>
</div>`,
      },
      {
        etiqueta: 'formInputFecha',
        contenido: `<div class="form-input-fecha item-componente">

    <% if(config.tipo === 'FECHA_SIMPLE') { %>
        <div class="fecha-simple-contenedor">
            <div>
                <% if (config.label) { %>
                    <span class="titulo-fecha"> <%= config.label %> </span>
                <% } %>
            </div>
            <div class="container-input-fecha">
                <% if (value.fecha) { %>
                    <span><%= value.fecha %></span>
                <% } %>
            </div>
        </div>
    <% } %>

    <% if(config.tipo === 'FECHA_SIMPLE_CON_HORAS') { %>
            <table class="table-fechas" style="width: <% if (config.ancho === 4) { %> 100% <% } else if(config.ancho === 3) { %> 75% <% } else if(config.ancho === 2) { %> 50% <% } else { %> 25% <% } %>;">
                <tbody>
                <% if (config.label || config.labelHora) { %>
                    <tr>
                        <% if (config.label) { %>
                            <td class="titulo-fecha">
                                <span><%= config.label %></span>
                            </td>
                        <% } %>
                        <% if (config.labelHora) { %>
                            <td class="titulo-fecha-hora">
                                <span><%= config.labelHora %></span>
                            </td>
                        <% } %>
                    </tr>
                <% } %>
                <tr>
                    <% if (value.fecha) { %>
                        <td>
                            <span><%= value.fecha %></span>
                        </td>
                    <% } %>
                    <% if (value.hora) { %>
                        <td>
                            <span class="hora-simple"><%= value.hora %></span>
                        </td>
                    <% } %>
                </tr>
                </tbody>
            </table>
    <% } %>

    <% if((value.fechaInicio || value.fechaFin) && (config.tipo === 'RANGO_FECHAS_CON_HORAS')) { %>
            <table class="table-fechas" style="width: <% if (config.ancho === 4) { %> 100% <% } else if(config.ancho === 3) { %> 75% <% } else if(config.ancho === 2) { %> 50% <% } else { %> 25% <% } %>;">
                <tbody>
                <% if (config.labelFechaInicio || config.labelHoraInicio) { %>
                    <tr>
                        <% if (config.labelFechaInicio) { %>
                            <td class="titulo-fecha-inicio">
                                <span><%= config.labelFechaInicio %></span>
                            </td>
                        <% } %>
                        <% if (config.labelHoraInicio) { %>
                            <td class="titulo-hora-inicio">
                                <span><%= config.labelHoraInicio %></span>
                            </td>
                        <% } %>
                    </tr>
                <% } %>
                <tr>
                    <% if (value.fechaInicio) { %>
                        <td>
                            <span><%= value.fechaInicio %></span>
                        </td>
                    <% } %>
                    <% if (value.horaInicio) { %>
                        <td>
                            <span class="hora-inicio"><%= value.horaInicio %></span>
                        </td>
                    <% } %>
                </tr>
                <% if (config.labelFechaFin || config.labelHoraFin) { %>
                    <tr>
                        <% if (config.labelFechaFin) { %>
                            <td class="titulo-fecha-fin">
                                <span><%= config.labelFechaFin %></span>
                            </td>
                        <% } %>
                        <% if (config.labelHoraFin) { %>
                            <td class="titulo-hora-fin">
                                <span><%= config.labelHoraFin %></span>
                            </td>
                        <% } %>
                    </tr>
                <% } %>
                <tr>
                    <% if (value.fechaFin) { %>
                        <td style="padding-top: 5px">
                            <span><%= value.fechaFin %></span>
                        </td>
                    <% } %>
                    <% if (value.horaFin) { %>
                        <td>
                            <span class="hora-fin"><%= value.horaFin %></span>
                        </td>
                    <% } %>
                </tr>
                </tbody>
            </table>
    <% } %>

    <% if((value.fechaInicio || value.fechaFin) && (config.tipo === 'RANGO_FECHAS')) { %>
            <table class="table-fechas" style="width: <% if (config.ancho === 4) { %> 100% <% } else if(config.ancho === 3) { %> 75% <% } else if(config.ancho === 2) { %> 50% <% } else { %> 25% <% } %>;">
                <tbody>
                <% if (config.labelFechaInicio || config.labelFechaFin) { %>
                    <tr>
                        <% if (config.labelFechaInicio) { %>
                            <td class="titulo-fecha-inicio">
                                <span><%= config.labelFechaInicio %></span>
                            </td>
                        <% } %>
                        <% if (config.labelFechaFin) { %>
                            <td class="titulo-fecha-fin">
                                <span><%= config.labelFechaFin %></span>
                            </td>
                        <% } %>
                    </tr>
                <% } %>
                <tr>
                    <% if (value.fechaInicio) { %>
                        <td>
                            <span><%= value.fechaInicio %></span>
                        </td>
                    <% } %>
                    <% if (value.fechaFin) { %>
                        <td>
                            <span class="hora-inicio"><%= value.fechaFin %></span>
                        </td>
                    <% } %>
                </tr>
                </tbody>
            </table>
    <% } %>

</div>
`,
      },
      {
        etiqueta: 'formInputLista',
        contenido: `<div class="form-input-lista item-componente">
    <table class="table-lista" style="width: 100%">
        <tbody>
        <tr>
            <% if (config.label) { %>
                <th class="titulo-lista">
                    <%= config.label %>:
                </th>
            <% } %>
        </tr>
        <tr>
            <td>
                <% value.opcionesSeleccionadas?.forEach((item, index) => { %>
                    <% if (!(index > 0 && config.tipo === 'SELECCION_SIMPLE')) { %>
                        <% if (item) { %>
                            <span><%= item %></span><% if (index < value.opcionesSeleccionadas.length - 1 && config.tipo !== 'SELECCION_SIMPLE') { %>,<% } %>
                        <% } %>
                    <% } %>
                <% }); %>
            </td>
        </tr>
        </tbody>
    </table>
</div>`,
      },
      {
        etiqueta: 'formInputOpciones',
        contenido: `<div class="form-input-opciones item-componente">
    <% if(config.label) { %>
        <span class="titulo-opciones">
            <%= config.label %>:
        </span>
    <% } %>
    <div style="width: 100%; overflow: hidden;">
        <% config.opciones.forEach((item) => { %>
            <div style="float: <% if (config.horizontal) { %> left <% } else { %> unset <% } %>;">
                <div class="option-item" style="page-break-inside: avoid; <% if (config.horizontal) { %> margin-left: 10px <% } %>">
                    <% if (value.opcionesSeleccionadas.includes(item)) { %>
                        <div class="<% if (config.tipo === 'SELECCION_UNICA') { %> option-selected-radio <% } else { %> option-selected <% } %>"> </div>
                    <% } else { %>
                        <div class="<% if (config.tipo === 'SELECCION_UNICA') { %> option-unselected-radio <% } else { %> option-unselected <% } %>"> </div>
                    <% } %>
                    <p style="width: 100%"><%= item %></p>
                </div>
            </div>
        <% }); %>
    </div>
</div>`,
      },
      {
        etiqueta: 'formInputTexto',
        contenido: `<div class="form-input-texto item-componente">

    <div style="width: 100%">
        <% if(value.label) { %>
            <div class="contenedor-titulo-texto">
                <label class="titulo-texto">
                    <%= value.label %>
                </label>
            </div>
        <% } %>
        <div class="contenedor-value-texto">
            <label class="value-texto">
                <%= value.texto %>
            </label>
        </div>
    </div>
</div>`,
      },
      {
        etiqueta: 'listaContactos',
        contenido: `<style>
    .item-contacto-presente {
        margin-top: 8px;
    }
</style>
<!-- CREAMOS LOS ITEMS COMO UNA CARTA: SEÑOR: ITEM.NOMBRE ITEM.CARGO ITEM.ENTIDAD PRESENTE -->
<% if(value.items.length> 0) { %>
    <div class="lista-contactos item-componente">
        <% value.items.forEach((contacto)=> { %>
            <div class="item-contacto">
                <div>Señor(a): </div>
                <div class="item-contacto-nombre">
                    <%= contacto.nombre %>
                </div>
                <div class="item-contacto-cargo">
                    <%= contacto.cargo %>
                </div>
                <div class="item-contacto-entidad">
                    <%= contacto.nombreEntidad %>
                </div>
                <div class="item-contacto-direccion">
                    <%= contacto.direccion %>
                </div>
                <div class="item-contacto-presente">Presente.-</div>
            </div>
            <% }) %>
    </div>
    <% } %>`,
      },
      {
        etiqueta: 'piePagina',
        contenido: `<% if(value.piePagina) { %>
    <%- cssStyleTag %>
    <div class="ck ck-content ck-editor__editable ck-editor__editable_inline item-componente">
        <%- value.piePagina %>
    </div>
<% } %>`,
      },
      {
        etiqueta: 'referencia',
        contenido: `<% if(value.items?.length > 0) { %>
    <table class="referencia item-componente" style="width: 100%">
        <tbody>
        <tr>
            <th class="titulo-encabezado">Referencias:</th>
            <% if (value.generarPdf === true) { %>
                <td>
                    <% value.items.forEach((referencia, index) => { %>
                        <span><%= referencia.cite %></span><% if (index < value.items.length - 1) { %>,<% } %>
                    <% }); %>
                </td>
            <% } else { %>
                <td>
                    <ul>
                        <% value.items.forEach((referencia, index) => { %>
                            <li>
                                <a href="<%= process.env.URL_FRONTEND %>admin/documentos/<%= referencia.idDocumento %>" target="_blank" title="<%= referencia.asunto %>"><%= referencia.cite %></a>
                            </li>
                        <% }); %>
                    </ul>
                </td>
            <% } %>
        </tr>
        </tbody>
    </table>
<% } %>`,
      },
      {
        etiqueta: 'referenciaExterna',
        contenido: `<% if(value.items.length > 0) { %>
    <table class="referencia item-componente" style="width: 100%">
        <tbody>
        <tr>
            <th class="titulo-encabezado">Referencias:</th>
            <% if (value.generarPdf === true) { %>
                <td>
                    <% value.items.forEach((referencia, index) => { %>
                        <span><%= referencia.cite %></span><% if (index < value.items.length - 1) { %>,<% } %>
                    <% }); %>
                </td>
            <% } else { %>
                <td>
                    <ul>
                        <% value.items.forEach((referencia, index) => { %>
                            <li>
                                <a href="<%= referencia.url %>" target="_blank"><%= referencia.cite %></a>
                            </li>
                        <% }); %>
                    </ul>
                </td>
            <% } %>
        </tr>
        </tbody>
    </table>
<% } %>`,
      },
      {
        etiqueta: 'respuestaCiudadano',
        contenido: `<% if(value.items.length > 0 && value.responderCiudadano) { %>
    <div class="respuesta-ciudadano item-componente">
        <% value.items.forEach((ciudadano) => { %>
            <div class="item-contacto">
                <div class="item-ciudadano-nombre"><%= ciudadano.nombre %></div>
                <div class="item-ciudadano-titulo"><%= ciudadano.titulo %></div>
                <div class="item-ciudadano-presente">Presente.-</div>
            </div>
        <% }) %>
    </div>
<% } %>`,
      },
      {
        etiqueta: 'saltoPagina',
        contenido: `<% if(value.saltoPagina === 'HTML') { %>
            <div class='ck-content'>
                <div class="page-break">
                    <span class="page-break__label">Salto de página</span>
                </div>
            </div>
        <% } %>

        <% if(value.saltoPagina === 'PDF') { %>
            <div class="salto-pagina"></div>
        <% } %>`,
      },
      {
        etiqueta: 'textoHTML',
        contenido: `<div class="texto-html ck ck-content ck-editor__editable ck-editor__editable_inline item-componente">
            <%- value %>
        </div>
        `,
      },
      {
        etiqueta: 'titulo',
        contenido: `<div class="titulo item-componente text-<%= config.position %> ">
            <h2 style="font-size: <%= config.textSize %>">
                <span class="text-<%= config.textWeight %>">
                    <%= config.titulo || '' %>
                </span>
            </h2>
        </div>
        `,
      },
    ]

    for (const componente of componentes) {
      // buscamos le componente en la tabla componentes
      const compResult = await queryRunner.query(
        `SELECT * FROM administracion.componentes WHERE etiqueta = '${componente.etiqueta}'`
      )

      if (!compResult.length) continue

      // actualizamos el contenido del componente
      await queryRunner.manager.save(
        new ComponentesEjs({
          idComponente: compResult[0].id,
          contenido: componente.contenido,
          version: 1,
          usuarioCreacion: USUARIO_SISTEMA,
          transaccion: 'SEEDS',
          estado: 'ACTIVO',
        })
      )
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
