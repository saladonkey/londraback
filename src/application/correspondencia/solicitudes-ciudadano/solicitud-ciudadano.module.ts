import { Module } from '@nestjs/common'
import { SolicitudCiudadanoController } from './controller'
import { SolicitudCiudadanoService } from './service'
import { DocumentoModule } from '../documentos/documento.module'
import { HojaRutaModule } from '../hojas-ruta/hoja-ruta.module'
import { AdminModule } from '../../admin/admin.module'
import { DerivacionModulo } from '../derivaciones/derivacion.module'
import { UsuarioModule } from '../../../core/usuario/usuario.module'
import { PermisoDerivacionModule } from '../../admin/permisos-derivacion/permiso-derivacion.module'
import { CiudadanoEntidadModule } from '../../admin/ciudadano-entidad/ciudadano-entidad.module'
import { GestorCiteModulo } from '../gestor-cites/gestor-cite.module'
import { RevisionDocModule } from '../revisiones-doc/revision-doc.module'
import { AprobacionFirmaModulo } from '../aprobaciones-firmas/aprobacion-firma.module'
import { AprobacionDocumentoModule } from '../../aprobacion-documento/aprobacion-documento.module'
import { AprobacionCallbackController } from './controller/aprobacion-callback.controller'
import { AprobacionCallbackService } from './service/aprobacion-callback.service'
import { ComponenteModule } from '../../componentes/componente.module'
import { VentanillaModule } from '../../admin/ventanillas/ventanilla.module'
import { ConfigService } from '@nestjs/config'
import { JwtService } from '@nestjs/jwt'

@Module({
  imports: [
    HojaRutaModule,
    DocumentoModule,
    AdminModule,
    DerivacionModulo,
    UsuarioModule,
    PermisoDerivacionModule,
    CiudadanoEntidadModule,
    GestorCiteModulo,
    RevisionDocModule,
    AprobacionFirmaModulo,
    AprobacionDocumentoModule,
    ComponenteModule,
    VentanillaModule,
  ],
  exports: [SolicitudCiudadanoService],
  controllers: [SolicitudCiudadanoController, AprobacionCallbackController],
  providers: [
    SolicitudCiudadanoService,
    AprobacionCallbackService,
    ConfigService,
    JwtService,
  ],
})
export class SolicitudCiudadanoModule {}
