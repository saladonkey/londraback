import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'

import {
  SWAGGER_API_CURRENT_VERSION,
  SWAGGER_API_DESCRIPTION,
  SWAGGER_API_NAME,
  SWAGGER_API_ROOT,
  SWAGGER_NIDO_API_CURRENT_VERSION,
  SWAGGER_NIDO_API_DESCRIPTION,
  SWAGGER_NIDO_API_NAME,
  SWAGGER_NIDO_API_ROOT,
} from './common/constants'
import { UsuarioModule } from './core/usuario/usuario.module'
import { INestApplication } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { ParametroModule } from './application/parametricas/parametro.module'
import { DocumentoModule } from './application/correspondencia/documentos/documento.module'
import { GestorCorrespondenciaModule } from './application/admin/gestores-correspondencia/gestor-correspondencia.module'
import { HojaRutaModule } from './application/correspondencia/hojas-ruta/hoja-ruta.module'
import { VentanillaModule } from './application/admin/ventanillas/ventanilla.module'
import { VerificacionDocumentoModule } from './application/correspondencia/verificacion-documentos/verificacion-documento.module'
import { CargoModule } from './application/admin/cargos/cargo.module'
import { PlantillaModule } from './application/admin/plantillas/plantilla.module'
import { EntidadModule } from './application/admin/entidades/entidad.module'
import { OrganismoModule } from './application/admin/organismos/organismo.module'
import { PermisoDerivacionModule } from './application/admin/permisos-derivacion/permiso-derivacion.module'
import { RegionalModule } from './application/admin/regionales/regional.module'
import { UsuarioInternoModule } from './application/admin/usuarios-internos/usuario-interno.module'
import { SolicitudCiudadanoModule } from './application/correspondencia/solicitudes-ciudadano/solicitud-ciudadano.module'
import { PermisoDocumentosModule } from './application/admin/permisos-documentos/permiso-documentos.module'
import { TransferenciaModule } from './application/admin/transferencias/transferencias.module'
import { AprobacionDocumentoModule } from './application/aprobacion-documento/aprobacion-documento.module'
import { BandejaDocumentoModule } from './application/correspondencia/bandeja-documentos/bandeja-documento.module'
import { SolicitudModule } from './application/correspondencia/solicitudes-ventanilla/solicitud.module'
import { DashboardModule } from './application/dashboard/dashboard.module'
import { PublicoModule } from './application/publico/publico.module'
import { StorageModule } from './application/storage/storage.module'
import { ApiExternoNidoLondrasModule } from './application/api-externo-nido-londras/api-externo-nido-londras.module'

export function createSwagger(app: INestApplication, nido = false) {
  const SWAGGER_SERVER =
    app.get(ConfigService).get('SWAGGER_SERVER') || 'http://localhost:3000/'
  const PATH_SUBDOMAIN = app.get(ConfigService).get('PATH_SUBDOMAIN') || ''

  const options = new DocumentBuilder()
    .setTitle(nido ? SWAGGER_NIDO_API_NAME : SWAGGER_API_NAME)
    .setDescription(
      nido ? SWAGGER_NIDO_API_DESCRIPTION : SWAGGER_API_DESCRIPTION
    )
    .setVersion(
      nido ? SWAGGER_NIDO_API_CURRENT_VERSION : SWAGGER_API_CURRENT_VERSION
    )
    .addBearerAuth()
    .addServer(`${SWAGGER_SERVER}${PATH_SUBDOMAIN}`)
    .build()

  const document = SwaggerModule.createDocument(app, options, {
    include: [
      ...(nido
        ? [ApiExternoNidoLondrasModule]
        : [
            UsuarioModule,
            DocumentoModule,
            GestorCorrespondenciaModule,
            HojaRutaModule,
            VentanillaModule,
            VerificacionDocumentoModule,
            CargoModule,
            PlantillaModule,
            EntidadModule,
            GestorCorrespondenciaModule,
            OrganismoModule,
            PermisoDerivacionModule,
            RegionalModule,
            UsuarioInternoModule,
            VentanillaModule,
            ParametroModule,
            SolicitudCiudadanoModule,
            PermisoDocumentosModule,
            TransferenciaModule,
            AprobacionDocumentoModule,
            BandejaDocumentoModule,
            SolicitudModule,
            DashboardModule,
            PublicoModule,
            StorageModule,
          ]),
    ],
  })
  SwaggerModule.setup(
    nido ? SWAGGER_NIDO_API_ROOT : SWAGGER_API_ROOT,
    app,
    document
  )
}
