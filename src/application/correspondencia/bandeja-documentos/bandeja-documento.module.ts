import { Module } from '@nestjs/common'
import {
  BandejaDocumentoController,
  DocumentoExternoController,
} from './controller'
import {
  BandejaDocumentoService,
  FlujoAsociacionDocumentoService,
  FlujoDocumentoExternoService,
  VerificaAccesoDocumentoService,
} from './service'
import { DocumentoModule } from '../documentos/documento.module'
import { HojaRutaModule } from '../hojas-ruta/hoja-ruta.module'
import { RevisionDocModule } from '../revisiones-doc/revision-doc.module'
import { GestorCiteModulo } from '../gestor-cites/gestor-cite.module'
import { PlantillaModule } from '../../admin/plantillas/plantilla.module'
import { DerivacionModulo } from '../derivaciones/derivacion.module'
import { AprobacionFirmaModulo } from '../aprobaciones-firmas/aprobacion-firma.module'
import { FlujoDocumentoService } from './service/flujo-documento.service'
import { ComponenteModule } from '../../componentes/componente.module'
import { UsuarioInternoModule } from '../../admin/usuarios-internos/usuario-interno.module'
import { FlujoAnulacionDocumentoService } from './service/flujo-anulacion-documento.service'
import { OrganismoModule } from '../../admin/organismos/organismo.module'
import {
  PermisosDocumentoService,
  FlujoDocumentoMasivoService,
} from './service'
import { CargoModule } from '../../admin/cargos/cargo.module'
import { UsuarioModule } from '../../../core/usuario/usuario.module'
import { BandejaHojaRutaModule } from '../bandeja-hojas-ruta/bandeja-hoja-ruta.module'
import { PermisoDocumentosService } from '../../admin/permisos-documentos/service'
import { PermisoDocumentosRepository } from '../../admin/permisos-documentos/repository'
import { DetallePermisoDocumentosRepository } from '../../admin/permisos-documentos/repository/detalle-permiso-documentos.repository'
import { UsuarioRepository } from '../../../core/usuario/repository/usuario.repository'
import { EntidadRepository } from '../../admin/entidades/repository'
import { RegionalRepository } from '../../admin/regionales/repository'
import { OrganismoRepository } from '../../admin/organismos/repository'
import { DocumentosStorageService } from './service/documentos-storage.service'
import { CompartidosModule } from '../../compartidos/compartidos.module'
import { DocumentoExternoService } from './service/documento-externo.service'
import { ExternalServicesModule } from '../../../core/external-services/external.module'
import { SolicitudesExternasSalidaRepository } from '../documentos/repository/solicitudes-externas-salida.repository'
import { ConsultaCargoRepository } from '../../admin/cargos/repository'
import { EntidadModule } from '../../admin/entidades/entidad.module'
import { JwtService } from '@nestjs/jwt'

@Module({
  imports: [
    DocumentoModule,
    HojaRutaModule,
    RevisionDocModule,
    GestorCiteModulo,
    PlantillaModule,
    DerivacionModulo,
    AprobacionFirmaModulo,
    ComponenteModule,
    UsuarioInternoModule,
    OrganismoModule,
    CargoModule,
    UsuarioModule,
    BandejaHojaRutaModule,
    CompartidosModule,
    ExternalServicesModule,
    EntidadModule,
  ],
  exports: [
    VerificaAccesoDocumentoService,
    DocumentosStorageService,
    FlujoDocumentoExternoService,
  ],
  controllers: [BandejaDocumentoController, DocumentoExternoController],
  providers: [
    BandejaDocumentoService,
    DocumentoExternoService,
    FlujoDocumentoService,
    FlujoAnulacionDocumentoService,
    PermisosDocumentoService,
    FlujoDocumentoMasivoService,
    FlujoAsociacionDocumentoService,
    PermisoDocumentosService,
    DocumentosStorageService,
    VerificaAccesoDocumentoService,
    PermisoDocumentosRepository,
    FlujoDocumentoExternoService,
    DetallePermisoDocumentosRepository,
    UsuarioRepository,
    EntidadRepository,
    RegionalRepository,
    OrganismoRepository,
    SolicitudesExternasSalidaRepository,
    ConsultaCargoRepository,
    JwtService,
  ],
})
export class BandejaDocumentoModule {}
